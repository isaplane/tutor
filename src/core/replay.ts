import { hash } from './canonical';
import type { CatalogIndex } from './catalog';
import type { Assessment, Diagnostic, LearningEvent, Snapshot } from './schemas';

export const PROJECTION_POLICY = 'effective-evidence.v1';
export type EvidenceStatus = 'effective' | 'superseded' | 'invalidated' | 'unresolved' | 'conflict';
export interface Observation {
  eventId: string;
  competencyId: string;
  sessionId: string;
  assessedAt: string;
  status: EvidenceStatus;
  source: Assessment['provenance'];
  assistance: Assessment['assistance'];
  confidence: Assessment['confidence'];
  rubricVersion: string;
  reasons: string[];
}
export interface EvidenceProjection {
  policyVersion: string;
  definitionRevision: string;
  inputHash: string;
  revision: string;
  observations: Observation[];
  diagnostics: Diagnostic[];
}
export interface ReplayInput {
  catalog: CatalogIndex;
  events: readonly LearningEvent[];
  snapshots: readonly Snapshot[];
  conflictingEventIds?: ReadonlySet<string>;
  conflictingSnapshotIds?: ReadonlySet<string>;
}

/** Technical applicability only: no scores, mastery stages, scheduling or grading. */
export function replay(input: ReplayInput): EvidenceProjection {
  const diagnostics: Diagnostic[] = [];
  const events = new Map<string, LearningEvent>();
  const snapshots = new Map<string, Snapshot>();
  const eventConflicts = new Set(input.conflictingEventIds);
  const snapshotConflicts = new Set(input.conflictingSnapshotIds);
  const eventVariants = new Map<string, Set<string>>(), snapshotVariants = new Map<string, Set<string>>();
  const submissions = new Map<string, Snapshot>();
  for (const event of input.events) {
    const old = events.get(event.id);
    if (old && hash(old) !== hash(event)) eventConflicts.add(event.id);
    const variants = eventVariants.get(event.id) ?? new Set<string>(); variants.add(hash(event)); eventVariants.set(event.id, variants);
    if (!old || hash(event) < hash(old)) events.set(event.id, event);
  }
  for (const snapshot of input.snapshots) {
    const old = snapshots.get(snapshot.id);
    if (old && hash(old) !== hash(snapshot)) snapshotConflicts.add(snapshot.id);
    const previous = submissions.get(snapshot.submissionId);
    if (previous && hash(previous) !== hash(snapshot)) { snapshotConflicts.add(previous.id); snapshotConflicts.add(snapshot.id); }
    submissions.set(snapshot.submissionId, snapshot);
    const variants = snapshotVariants.get(snapshot.id) ?? new Set<string>(); variants.add(hash(snapshot)); snapshotVariants.set(snapshot.id, variants);
    if (!old || hash(snapshot) < hash(old)) snapshots.set(snapshot.id, snapshot);
  }
  const invalidEvents = new Set<string>();
  const reasons = new Map<string, Set<string>>();
  const mark = (id: string, detail: string) => {
    invalidEvents.add(id); const values = reasons.get(id) ?? new Set<string>(); values.add(detail); reasons.set(id, values);
  };
  const issue = (id: string, code: string, detail: string) => {
    diagnostics.push({ id, code, detail }); mark(id, `${code}: ${detail}`);
  };
  const snapshotValid = (id: string, event: LearningEvent): Snapshot | undefined => {
    const snapshot = snapshots.get(id);
    if (!snapshot || snapshotConflicts.has(id)) { issue(event.id, 'unresolved_snapshot', id); return undefined; }
    if (snapshot.sessionId !== event.sessionId) { issue(event.id, 'snapshot_session_mismatch', id); return undefined; }
    const seen = new Set<string>([id]); let current = snapshot;
    while (current.previousSnapshotId) {
      const previous = snapshots.get(current.previousSnapshotId);
      if (!previous || snapshotConflicts.has(previous.id) || seen.has(previous.id) || previous.sessionId !== snapshot.sessionId || previous.exerciseId !== snapshot.exerciseId) {
        issue(event.id, 'unresolved_previous_snapshot', current.previousSnapshotId); return undefined;
      }
      seen.add(previous.id); current = previous;
    }
    return snapshot;
  };
  for (const event of events.values()) {
    if (eventConflicts.has(event.id)) { issue(event.id, 'event_id_conflict', event.id); continue; }
    const domain = input.catalog.resolve(event.domainId, 'domain');
    const session = input.catalog.resolve(event.sessionId, 'session');
    if (!domain || session?.kind !== 'session' || session.domainId !== event.domainId)
      issue(event.id, 'unresolved_catalog', 'Domain or session missing, conflicted or mismatched');
    for (const id of [event.domainId, event.sessionId])
      if (input.catalog.problemsFor(id).length) issue(event.id, 'catalog_invalid', id);
    if ('snapshotId' in event) snapshotValid(event.snapshotId, event);
    if (event.kind === 'assessment.recorded') {
      const competency = input.catalog.resolve(event.competencyId, 'competency');
      if (competency?.kind !== 'competency' || competency.domainId !== event.domainId ||
          input.catalog.problemsFor(event.competencyId).length ||
          (session?.kind === 'session' && !session.targetCompetencyIds.includes(event.competencyId)))
        issue(event.id, 'unresolved_competency', event.competencyId);
      if (domain?.kind === 'domain' && (!domain.assessmentTypes.includes(event.exerciseType) ||
          event.rubricSnapshot.criteria.some(c => !domain.dimensions.some(d => d.id === c.dimensionId))))
        issue(event.id, 'unresolved_domain_rubric', event.rubricSnapshot.id);
      if (competency?.kind === 'competency' && competency.rubric.id === event.rubricSnapshot.id &&
          competency.rubric.version === event.rubricSnapshot.version && hash(competency.rubric) !== hash(event.rubricSnapshot))
        issue(event.id, 'rubric_version_conflict', event.rubricSnapshot.version);
      if (event.provenance.kind === 'native_text') {
        const snapshot = snapshotValid(event.provenance.snapshotId, event);
        if (snapshot && (snapshot.exerciseId !== event.exerciseId || snapshot.contextKey !== event.contextKey ||
            snapshot.assistance !== event.assistance || event.result.some(c => c.evidenceExcerpt && !snapshot.responseText.includes(c.evidenceExcerpt))))
          issue(event.id, 'snapshot_evidence_mismatch', snapshot.id);
      }
    }
  }
  const invalidated = new Set<string>();
  for (const event of events.values()) if (event.kind === 'response.invalidated' && !invalidEvents.has(event.id)) invalidated.add(event.snapshotId);

  const successors = new Map<string, Set<string>>();
  const predecessors = new Map<string, Set<string>>();
  const correctionErrors = new Set<string>();
  for (const event of events.values()) if (event.kind === 'assessment.superseded') {
    const original = events.get(event.originalEventId), replacement = events.get(event.replacementEventId);
    const targets = successors.get(event.originalEventId) ?? new Set<string>();
    targets.add(event.replacementEventId); successors.set(event.originalEventId, targets);
    const sources = predecessors.get(event.replacementEventId) ?? new Set<string>();
    sources.add(event.originalEventId); predecessors.set(event.replacementEventId, sources);
    if (invalidEvents.has(event.id) || invalidEvents.has(event.originalEventId) || invalidEvents.has(event.replacementEventId) ||
        original?.kind !== 'assessment.recorded' || replacement?.kind !== 'assessment.recorded' ||
        original.competencyId !== replacement.competencyId || original.sessionId !== replacement.sessionId ||
        original.domainId !== replacement.domainId || original.sessionId !== event.sessionId || original.domainId !== event.domainId) {
      issue(event.id, 'unresolved_correction', `${event.originalEventId} -> ${event.replacementEventId}`);
      correctionErrors.add(event.originalEventId); correctionErrors.add(event.replacementEventId);
    }
  }
  for (const [id, next] of successors) if (next.size > 1) correctionErrors.add(id);
  for (const [id, prev] of predecessors) if (prev.size > 1) correctionErrors.add(id);
  // In/out degree must be <=1. Cycles and ambiguous components are ineligible.
  const visited = new Set<string>();
  for (const root of successors.keys()) {
    const chain = new Set<string>(); let current: string | undefined = root;
    while (current && !visited.has(current)) {
      if (chain.has(current)) { for (const id of chain) correctionErrors.add(id); break; }
      chain.add(current); current = successors.get(current)?.values().next().value;
    }
    for (const id of chain) visited.add(id);
  }
  const pending = [...correctionErrors];
  for (let i = 0; i < pending.length; i++) {
    const id = pending[i]!;
    for (const adjacent of [...(successors.get(id) ?? []), ...(predecessors.get(id) ?? [])])
      if (!correctionErrors.has(adjacent)) { correctionErrors.add(adjacent); pending.push(adjacent); }
  }
  for (const id of correctionErrors) issue(id, 'correction_conflict', 'Correction component is unresolved, ambiguous or cyclic');

  const observations: Observation[] = [];
  for (const event of events.values()) if (event.kind === 'assessment.recorded') {
    let status: EvidenceStatus = 'effective';
    if (event.provenance.kind === 'native_text' && invalidated.has(event.provenance.snapshotId)) status = 'invalidated';
    if (successors.has(event.id)) status = 'superseded';
    if (invalidEvents.has(event.id)) status = 'unresolved';
    if (eventConflicts.has(event.id)) status = 'conflict';
    const details = [...(reasons.get(event.id) ?? [])];
    if (status === 'superseded') details.push('Append-only correction replaces this observation');
    if (status === 'invalidated') details.push('Referenced response was explicitly invalidated');
    observations.push({ eventId: event.id, competencyId: event.competencyId, sessionId: event.sessionId,
      assessedAt: event.assessedAt, status, source: event.provenance, assistance: event.assistance,
      confidence: event.confidence, rubricVersion: event.rubricSnapshot.version, reasons: details.sort() });
  }
  observations.sort((a, b) => a.assessedAt.localeCompare(b.assessedAt) || a.eventId.localeCompare(b.eventId));
  diagnostics.sort((a, b) => `${a.id}:${a.code}:${a.detail}`.localeCompare(`${b.id}:${b.code}:${b.detail}`));
  const inputHash = hash({ policy: PROJECTION_POLICY, catalog: input.catalog.revision,
    events: [...events.values()].sort((a, b) => a.id.localeCompare(b.id)),
    snapshots: [...snapshots.values()].sort((a, b) => a.id.localeCompare(b.id)),
    eventVariants: [...eventVariants].map(([id, hashes]) => [id, [...hashes].sort()]).sort(),
    snapshotVariants: [...snapshotVariants].map(([id, hashes]) => [id, [...hashes].sort()]).sort(),
    eventConflicts: [...eventConflicts].sort(), snapshotConflicts: [...snapshotConflicts].sort() });
  return { policyVersion: PROJECTION_POLICY, definitionRevision: input.catalog.revision, inputHash,
    revision: hash({ inputHash, observations, diagnostics }), observations, diagnostics };
}
