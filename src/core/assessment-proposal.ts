import { z } from 'zod';
import { bytes, canonical, hash } from './canonical';
import type { CatalogIndex } from './catalog';
import { assistanceSchema, catalogSchema, competencySchema, confidenceSchema, domainSchema, hashSchema, idSchema, LIMITS, snapshotSchema } from './schemas';
import type { Snapshot } from './schemas';

export const ASSESSMENT_PROPOSAL_VERSION = 'assessment.proposal.v1';
export const ASSESSMENT_LIMITS = Object.freeze({ proposalBytes: 16 * 1024, targetBytes: 24 * 1024,
  excerptCharacters: 1024, rationaleCharacters: 1024, jsonDepth: 8 });
const token = z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/);
const selectionSchema = z.strictObject({ sessionId: idSchema, competencyId: idSchema, exerciseType: token });
export type AssessmentSelection = z.infer<typeof selectionSchema>;

/** App-selected definitions, copied at capture time. This is not a wire prompt. */
export const assessmentTargetSchema = z.strictObject({ version: z.literal('assessment.target.v1'),
  sessionId: idSchema, domain: domainSchema, competency: competencySchema, exerciseType: token, targetHash: hashSchema,
}).superRefine((target, context) => {
  const { targetHash, ...content } = target;
  if (targetHash !== hash(content) || bytes(canonical(target)) > ASSESSMENT_LIMITS.targetBytes ||
      !catalogSchema.safeParse(target.domain).success || !catalogSchema.safeParse(target.competency).success ||
      target.competency.domainId !== target.domain.id || !target.domain.assessmentTypes.includes(target.exerciseType) ||
      target.competency.rubric.criteria.some(c => !target.domain.dimensions.some(d => d.id === c.dimensionId)))
    context.addIssue({ code: 'custom', message: 'assessment_target_mismatch' });
});
export type AssessmentTarget = z.infer<typeof assessmentTargetSchema>;

/** Indexed lookup only. Neither the model nor a default picks the competency. */
export function pinAssessmentTarget(catalog: CatalogIndex, selection: AssessmentSelection): AssessmentTarget {
  try {
    const selected = selectionSchema.parse(selection);
    const session = catalog.resolve(selected.sessionId, 'session');
    const competency = catalog.resolve(selected.competencyId, 'competency');
    if (session?.kind !== 'session' || competency?.kind !== 'competency' ||
        !session.targetCompetencyIds.includes(competency.id) || session.domainId !== competency.domainId) throw new Error();
    const domain = catalog.resolve(competency.domainId, 'domain');
    if (!domain || [session.id, competency.id, domain.id].some(id => catalog.problemsFor(id).length)) throw new Error();
    const content = { version: 'assessment.target.v1', sessionId: session.id, domain, competency, exerciseType: selected.exerciseType };
    return assessmentTargetSchema.parse({ ...content, targetHash: hash(content) });
  } catch { throw new Error('assessment_target_refused'); }
}

const nonblank = (maximum: number) => z.string().min(1).max(maximum).refine(value => !!value.trim());
export const assessmentProposalSchema = z.strictObject({ version: z.literal(ASSESSMENT_PROPOSAL_VERSION),
  // These are echoes of app-owned bindings, never newly assigned identities.
  snapshotId: idSchema, snapshotHash: hashSchema, targetHash: hashSchema,
  assistance: assistanceSchema, confidence: confidenceSchema,
  results: z.array(z.strictObject({ criterionId: token, dimensionId: token, level: nonblank(200),
    evidence: z.strictObject({ start: z.number().int().min(0).max(65536), end: z.number().int().min(1).max(65536),
      excerpt: nonblank(ASSESSMENT_LIMITS.excerptCharacters) }),
    rationale: nonblank(ASSESSMENT_LIMITS.rationaleCharacters),
  })).min(1).max(32),
});
export type AssessmentProposal = z.infer<typeof assessmentProposalSchema>;

/** JSON.parse alone silently accepts duplicate keys, including escaped aliases.
 * Tokenize strings atomically; syntax is still checked by JSON.parse below. */
function unambiguousJson(raw: string): unknown {
  const tokens = raw.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:]/g) ?? [];
  const stack: (Set<string> | null)[] = [];
  for (let index = 0; index < tokens.length; index++) {
    const current = tokens[index]!;
    if (current === '{' || current === '[') {
      stack.push(current === '{' ? new Set() : null);
      if (stack.length > ASSESSMENT_LIMITS.jsonDepth) throw new Error();
    } else if (current === '}' || current === ']') stack.pop();
    else if (current.startsWith('"') && tokens[index + 1] === ':') {
      const keys = stack[stack.length - 1], key = JSON.parse(current) as string;
      if (!keys || keys.has(key)) throw new Error();
      keys.add(key);
    }
  }
  return JSON.parse(raw);
}

function splitsSurrogate(text: string, offset: number): boolean {
  return /[\uD800-\uDBFF]/.test(text.charAt(offset - 1)) && /[\uDC00-\uDFFF]/.test(text.charAt(offset));
}

/** Pure, fail-closed proposal admission. No IDs/provenance/events/mastery, writes,
 * rendering, requests or truncation. All rationale/excerpt text remains data. */
export function parseAssessmentProposal(raw: string, snapshotValue: Snapshot, targetValue: AssessmentTarget): AssessmentProposal {
  try {
    if (typeof raw !== 'string' || bytes(raw) > ASSESSMENT_LIMITS.proposalBytes) throw new Error();
    const proposal = assessmentProposalSchema.parse(unambiguousJson(raw));
    const snapshot = snapshotSchema.parse(snapshotValue), target = assessmentTargetSchema.parse(targetValue);
    if (bytes(canonical(snapshot)) > LIMITS.snapshotBytes || !snapshot.exerciseText.trim() || !snapshot.responseText.trim() ||
        snapshot.sessionId !== target.sessionId || proposal.snapshotId !== snapshot.id ||
        proposal.snapshotHash !== snapshot.contentHash || proposal.targetHash !== target.targetHash ||
        proposal.assistance !== snapshot.assistance) throw new Error();
    const criteria = new Map(target.competency.rubric.criteria.map(c => [c.id, c]));
    if (proposal.results.length !== criteria.size || new Set(proposal.results.map(r => r.criterionId)).size !== criteria.size) throw new Error();
    for (const result of proposal.results) {
      const criterion = criteria.get(result.criterionId), evidence = result.evidence;
      if (!criterion || result.dimensionId !== criterion.dimensionId || !criterion.performanceLevels.includes(result.level) ||
          evidence.end <= evidence.start || evidence.end > snapshot.responseText.length ||
          splitsSurrogate(snapshot.responseText, evidence.start) || splitsSurrogate(snapshot.responseText, evidence.end) ||
          snapshot.responseText.slice(evidence.start, evidence.end) !== evidence.excerpt) throw new Error();
    }
    // Rubric order is stable; label order never supplies a score or threshold.
    proposal.results.sort((a, b) => target.competency.rubric.criteria.findIndex(c => c.id === a.criterionId) -
      target.competency.rubric.criteria.findIndex(c => c.id === b.criterionId));
    return proposal;
  } catch { throw new Error('assessment_proposal_refused'); }
}
