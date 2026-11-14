import { z } from 'zod';
import { bytes, canonical, hash, newId, textHash } from '../core/canonical';
import { eventSchema, fixtureSchema, hashSchema, idSchema, LIMITS, snapshotSchema, diagnose } from '../core/schemas';
import type { Diagnostic, EvidenceFixture, LearningEvent, Snapshot } from '../core/schemas';
import { replay } from '../core/replay';
import type { EvidenceProjection } from '../core/replay';
import type { CatalogIndex } from '../core/catalog';
import { MASTERY_LIMITS } from '../core/mastery-policy';
import type { MasteryEvidenceWindow } from '../core/mastery-evidence';
import type { RecordIO } from './io';
import { safeRoot } from './io';

const entrySchema = z.strictObject({ id: idSchema, contentHash: hashSchema });
const commitSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('transaction.commit'), id: idSchema,
  writerId: idSchema, events: z.array(entrySchema).max(LIMITS.batchRecords), snapshots: z.array(entrySchema).max(16) });
const journalSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('transaction.pending'), id: idSchema,
  writerId: idSchema, fixture: fixtureSchema });
const headerSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('segment.header'),
  writerId: idSchema, runId: idSchema, segmentId: idSchema });
const bindingSchema = z.strictObject({ schemaVersion: z.literal(1), writerId: idSchema, ownerKey: hashSchema });
const conflictSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal('record.conflict'),
  recordKind: z.enum(['event', 'snapshot']), id: idSchema, variants: z.array(z.unknown()).min(1).max(4) });
type Commit = z.infer<typeof commitSchema>;
type Journal = z.infer<typeof journalSchema>;
interface EventEntry {
  id: string; contentHash: string; kind: LearningEvent['kind']; path: string; line: number;
  competencyId?: string; sessionId: string; snapshotId?: string; eventRefs: string[];
  assessedAt?: string;
}
interface Segment {
  revision: string; entries: EventEntry[]; bytes: number; records: number; writable: boolean;
  writerId: string; runId: string; eligible: boolean;
}
interface SnapshotEntry { id: string; contentHash: string; path: string; submissionId: string }
export interface ImportResult { accepted: string[]; duplicates: string[]; conflicts: string[]; transactionId?: string }

/** Authoritative files stay visible; indexes contain locators, never the only evidence copy. */
export class EvidenceLedger {
  readonly recordsRoot: string;
  readonly runId = newId();
  private tail: Promise<unknown> = Promise.resolve();
  private segments = new Map<string, Segment>();
  private snapshotFiles = new Map<string, SnapshotEntry>();
  private commits = new Map<string, Commit>();
  private conflictFiles = new Map<string, { eventIds: string[]; snapshotIds: string[] }>();
  private errors = new Map<string, Diagnostic[]>();
  private events = new Map<string, EventEntry[]>();
  private snapshots = new Map<string, SnapshotEntry[]>();
  private committedEvents = new Set<string>();
  private committedSnapshots = new Set<string>();
  private eventConflicts = new Set<string>();
  private snapshotConflicts = new Set<string>();
  private byCompetency = new Map<string, Set<string>>();
  private bySession = new Map<string, Set<string>>();
  private dependents = new Map<string, Set<string>>();
  private bySnapshot = new Map<string, Set<string>>();
  private projections = new Map<string, { catalogRevision: string; value: EvidenceProjection }>();
  private activePath: string | undefined;
  private activeText = '';
  private writerReady = false;
  private knownRuns = new Set<string>();
  private booting = true;
  constructor(readonly io: RecordIO, readonly root: string, readonly writerId: string, readonly ownerKey: string) {
    this.recordsRoot = `${safeRoot(root)}/Records`;
    idSchema.parse(writerId); hashSchema.parse(ownerKey);
  }
  private serial<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.tail.then(operation);
    this.tail = next.catch(() => undefined);
    return next;
  }
  async settled(): Promise<void> { await this.tail; }
  async initialize(): Promise<void> {
    return this.serial(async () => {
      for (const folder of ['Events', 'Responses', 'Pending', 'Commits', 'Imports', 'Conflicts', 'Writers', 'Cache'])
        await this.io.mkdir(`${this.recordsRoot}/${folder}`);
      const bindingPath = `${this.recordsRoot}/Writers/${this.writerId}.json`;
      if (await this.io.stat(bindingPath)) {
        try {
          const binding = bindingSchema.parse(JSON.parse(await this.readBounded(bindingPath, 1024)));
          this.writerReady = binding.writerId === this.writerId && binding.ownerKey === this.ownerKey;
        } catch { this.writerReady = false; }
      } else {
        await this.io.write(bindingPath, canonical({ schemaVersion: 1, writerId: this.writerId, ownerKey: this.ownerKey }));
        this.writerReady = true;
      }
      if (!this.writerReady) this.errors.set(bindingPath, [{ code: 'writer_identity_conflict', path: bindingPath,
        detail: 'Writer binding differs; rotate the installation writer ID before writing' }]);
      await this.scan();
      this.knownRuns = new Set([...this.segments.values()].filter(s => s.writerId === this.writerId).map(s => s.runId));
      this.booting = false;
      if (this.writerReady) await this.recoverInternal();
    });
  }
  diagnostics(): Diagnostic[] {
    return [...this.errors.values()].flat().concat(
      [...this.eventConflicts].map(id => ({ code: 'event_id_conflict', id, detail: 'Raw variants retained; no automatic resolution' })),
      [...this.snapshotConflicts].map(id => ({ code: 'snapshot_id_conflict', id, detail: 'Snapshot or submission identity conflict retained' })),
    ).sort((a, b) => `${a.path}:${a.id}:${a.code}`.localeCompare(`${b.path}:${b.id}:${b.code}`));
  }
  private async readBounded(path: string, maximum: number): Promise<string> {
    const stat = await this.io.stat(path);
    if (!stat) throw new Error('Missing record file');
    if (stat.size > maximum) throw new Error(`Oversized file (${stat.size} bytes, limit ${maximum}); left read-only`);
    const text = await this.io.read(path);
    if (bytes(text) > maximum) throw new Error('File grew beyond limit during read; left read-only');
    return text;
  }
  private async scan(): Promise<void> {
    const files = await this.io.list(this.recordsRoot);
    const present = new Set(files);
    for (const path of [...this.segments.keys(), ...this.snapshotFiles.keys(), ...this.commits.keys(), ...this.conflictFiles.keys()])
      if (!present.has(path)) await this.loadPath(path);
    for (const path of files.sort()) {
      if (this.isAuthority(path)) await this.loadPath(path);
      else if (path.startsWith(`${this.recordsRoot}/Imports/rejected-`))
        this.errors.set(path, [{ code: 'rejected_import', path, detail: 'Invalid import retained read-only; inspect the original JSON' }]);
      else if (path.startsWith(`${this.recordsRoot}/Imports/conflict-`))
        this.errors.set(path, [{ code: 'conflicting_import', path, detail: 'Conflicting import retained read-only' }]);
    }
    this.reindex(); this.projections.clear();
  }
  private isAuthority(path: string): boolean {
    return ['Events/', 'Responses/', 'Commits/', 'Conflicts/'].some(p => path.startsWith(`${this.recordsRoot}/${p}`));
  }
  /** Explicit full rebuild/recovery operation, never called by a targeted query. */
  async rebuild(): Promise<void> { return this.serial(() => this.scan()); }
  /** Vault notifications identify changed files. Same-size edits still get a content revision. */
  async refresh(paths: readonly string[]): Promise<void> {
    return this.serial(async () => {
      if (!paths.some(path => this.isAuthority(path))) return;
      for (const path of new Set(paths)) if (this.isAuthority(path)) await this.loadPath(path);
      this.reindex(); this.projections.clear();
    });
  }
  private async loadPath(path: string): Promise<void> {
    if (!this.isAuthority(path)) return;
    const previousSegment = this.segments.get(path), previousSnapshot = this.snapshotFiles.get(path);
    this.errors.delete(path);
    if (!await this.io.stat(path)) {
      this.segments.delete(path); this.snapshotFiles.delete(path); this.commits.delete(path); this.conflictFiles.delete(path);
      this.errors.set(path, [{ code: 'missing_record_file', path, detail: 'Previously indexed file is missing; affected evidence was invalidated' }]);
      return;
    }
    try {
      if (path.startsWith(`${this.recordsRoot}/Events/`)) {
        const text = await this.readBounded(path, LIMITS.segmentBytes);
        const revision = textHash(text);
        if (previousSegment?.revision === revision) return;
        const lines = text.split('\n');
        const header = headerSchema.parse(JSON.parse(lines[0]!));
        const errors: Diagnostic[] = [];
        let eligible = path === `${this.recordsRoot}/Events/${header.writerId}/${header.segmentId}.jsonl`;
        if (!eligible) errors.push({ code: 'segment_identity_conflict', path, detail: 'Segment path/header mismatch (possible sync copy); quarantined' });
        if (!this.booting && header.writerId === this.writerId && header.runId !== this.runId && !this.knownRuns.has(header.runId)) {
          this.writerReady = false; eligible = false;
          errors.push({ code: 'writer_identity_conflict', path, detail: 'Concurrent or copied writer detected; rotate writer identity' });
        }
        const entries: EventEntry[] = [];
        for (let line = 1; line < lines.length; line++) {
          const raw = lines[line]!;
          if (!raw && line === lines.length - 1) continue;
          try {
            if (line === lines.length - 1) throw new Error('Incomplete final JSONL line; retained read-only');
            if (bytes(raw) > LIMITS.eventBytes) throw new Error('Oversized event; retained read-only');
            const event = eventSchema.parse(JSON.parse(raw));
            const entry = this.entry(event, path, line);
            entries.push(entry);
            const previous = previousSegment?.entries.find(e => e.line === line);
            if (previous && previous.contentHash !== entry.contentHash) {
              // A changed authoritative record is visible as a conflict. Preserve its previous
              // complete value when available in the bounded revision cache.
              const oldText = await this.cachedSegment(path, previousSegment!.revision);
              const oldRaw = oldText?.split('\n')[line];
              if (oldRaw) await this.preserveConflict('event', previous.id, [JSON.parse(oldRaw), event]);
              else await this.preserveConflict('event', previous.id, [event]);
              if (previous.id !== event.id) await this.preserveConflict('event', event.id, [event]);
            }
          } catch (error) { errors.push({ ...diagnose(error, path), detail: `Line ${line + 1}: ${diagnose(error).detail}` }); }
        }
        if (previousSegment) for (const old of previousSegment.entries) {
          if (!entries.some(e => e.line === old.line)) {
            const oldText = await this.cachedSegment(path, previousSegment.revision);
            const raw = oldText?.split('\n')[old.line];
            if (raw) await this.preserveConflict('event', old.id, [JSON.parse(raw)]);
            else await this.preserveConflict('event', old.id, [{ lostContentHash: old.contentHash }]);
          }
        }
        if (entries.length > LIMITS.segmentRecords) { eligible = false; errors.push({ code: 'oversized_segment', path, detail: 'Record count exceeds segment limit; quarantined' }); }
        const segment: Segment = { revision, entries, bytes: bytes(text), records: entries.length,
          writable: !errors.length && text.endsWith('\n'), writerId: header.writerId, runId: header.runId, eligible };
        this.segments.set(path, segment);
        if (errors.length) this.errors.set(path, errors);
        await this.cacheSegment(path, revision, text);
      } else if (path.startsWith(`${this.recordsRoot}/Responses/`)) {
        const raw = await this.readBounded(path, LIMITS.snapshotBytes);
        const snapshot = snapshotSchema.parse(JSON.parse(raw));
        if (path !== `${this.recordsRoot}/Responses/${snapshot.id}.json`) throw new Error('Snapshot path/ID mismatch');
        if (previousSnapshot && previousSnapshot.contentHash !== hash(snapshot)) {
          const oldRaw = await this.cachedSegment(path, previousSnapshot.contentHash, LIMITS.snapshotBytes);
          await this.preserveConflict('snapshot', snapshot.id, oldRaw ? [JSON.parse(oldRaw), snapshot] : [snapshot]);
        }
        this.snapshotFiles.set(path, { id: snapshot.id, contentHash: hash(snapshot), path, submissionId: snapshot.submissionId });
        await this.cacheSegment(path, hash(snapshot), canonical(snapshot));
      } else if (path.startsWith(`${this.recordsRoot}/Commits/`)) {
        const commit = commitSchema.parse(JSON.parse(await this.readBounded(path, LIMITS.bundleBytes)));
        if (path !== `${this.recordsRoot}/Commits/${commit.id}.json`) throw new Error('Commit path/ID mismatch');
        this.commits.set(path, commit);
      } else if (path.startsWith(`${this.recordsRoot}/Conflicts/`)) {
        const conflict = conflictSchema.parse(JSON.parse(await this.readBounded(path, LIMITS.bundleBytes)));
        this.conflictFiles.set(path, { eventIds: conflict.recordKind === 'event' ? [conflict.id] : [],
          snapshotIds: conflict.recordKind === 'snapshot' ? [conflict.id] : [] });
      }
    } catch (error) {
      this.segments.delete(path); this.snapshotFiles.delete(path); this.commits.delete(path); this.conflictFiles.delete(path);
      this.errors.set(path, [diagnose(error, path)]);
    }
  }
  private entry(event: LearningEvent, path: string, line: number): EventEntry {
    return { id: event.id, contentHash: hash(event), kind: event.kind, path, line, sessionId: event.sessionId,
      ...(event.kind === 'assessment.recorded' ? { competencyId: event.competencyId, assessedAt: event.assessedAt } : {}),
      ...('snapshotId' in event ? { snapshotId: event.snapshotId } : event.kind === 'assessment.recorded' && event.provenance.kind === 'native_text' ? { snapshotId: event.provenance.snapshotId } : {}),
      eventRefs: event.kind === 'assessment.superseded' ? [event.originalEventId, event.replacementEventId] : [] };
  }
  private reindex(): void {
    for (const key of this.errors.keys()) if (key.startsWith('uncommitted:') || key.startsWith('orphan:')) this.errors.delete(key);
    for (const [path, errors] of this.errors) if (errors.every(e => e.code === 'incomplete_transaction')) this.errors.delete(path);
    this.events.clear(); this.snapshots.clear(); this.eventConflicts.clear(); this.snapshotConflicts.clear();
    this.committedEvents.clear(); this.committedSnapshots.clear();
    this.byCompetency.clear(); this.bySession.clear(); this.dependents.clear(); this.bySnapshot.clear();
    const add = (map: Map<string, Set<string>>, key: string, value: string) => {
      const values = map.get(key) ?? new Set<string>(); values.add(value); map.set(key, values);
    };
    for (const segment of this.segments.values()) for (const entry of segment.entries) {
      const values = this.events.get(entry.id) ?? []; values.push(entry); this.events.set(entry.id, values);
      add(this.bySession, entry.sessionId, entry.id);
      if (entry.competencyId) add(this.byCompetency, entry.competencyId, entry.id);
      if (entry.snapshotId) add(this.bySnapshot, entry.snapshotId, entry.id);
      for (const ref of entry.eventRefs) add(this.dependents, ref, entry.id);
    }
    for (const entry of this.snapshotFiles.values()) {
      const values = this.snapshots.get(entry.id) ?? []; values.push(entry); this.snapshots.set(entry.id, values);
    }
    const submissionIds = new Map<string, SnapshotEntry>();
    for (const entry of this.snapshotFiles.values()) {
      const old = submissionIds.get(entry.submissionId);
      if (old && old.contentHash !== entry.contentHash) { this.snapshotConflicts.add(old.id); this.snapshotConflicts.add(entry.id); }
      submissionIds.set(entry.submissionId, entry);
    }
    for (const [id, entries] of this.events) if (new Set(entries.map(e => e.contentHash)).size > 1) this.eventConflicts.add(id);
    for (const [id, entries] of this.snapshots) if (new Set(entries.map(e => e.contentHash)).size > 1) this.snapshotConflicts.add(id);
    for (const conflict of this.conflictFiles.values()) {
      for (const id of conflict.eventIds) this.eventConflicts.add(id);
      for (const id of conflict.snapshotIds) this.snapshotConflicts.add(id);
    }
    for (const commit of this.commits.values()) {
      // A cross-file transaction is effective only when every declared file/record matches.
      const complete = commit.events.every(e => this.events.get(e.id)?.some(v => v.contentHash === e.contentHash && this.segments.get(v.path)?.eligible)) &&
        commit.snapshots.every(s => this.snapshots.get(s.id)?.some(v => v.contentHash === s.contentHash));
      if (!complete) {
        this.errors.set(`${this.recordsRoot}/Commits/${commit.id}.json`, [{ code: 'incomplete_transaction', id: commit.id,
          detail: 'Commit members are missing or changed; all members withheld' }]);
        continue;
      }
      for (const entry of commit.events) this.committedEvents.add(`${entry.id}:${entry.contentHash}`);
      for (const entry of commit.snapshots) this.committedSnapshots.add(`${entry.id}:${entry.contentHash}`);
    }
    for (const [id, entries] of this.events) if (!entries.some(e => this.committedEvents.has(`${id}:${e.contentHash}`)))
      this.errors.set(`uncommitted:${id}`, [{ code: 'uncommitted_event', id, detail: 'No complete transaction commits this event' }]);
    else this.errors.delete(`uncommitted:${id}`);
    for (const [id, entries] of this.snapshots) if (!entries.some(e => this.committedSnapshots.has(`${id}:${e.contentHash}`)))
      this.errors.set(`orphan:${id}`, [{ code: 'orphan_snapshot', id, detail: 'Immutable response retained without a complete transaction' }]);
  }
  private cachePath(path: string): string { return `${this.recordsRoot}/Cache/${hash({ path })}.json`; }
  private async cacheSegment(path: string, revision: string, text: string): Promise<void> {
    // One bounded revision per source. This is an audit aid, never read as authority.
    const cache = this.cachePath(path), encoded = canonical({ revision, text });
    try {
      if (bytes(encoded) > LIMITS.cacheShardBytes) throw new Error('Derived cache shard exceeds limit');
      await this.io.write(cache, encoded); this.errors.delete(cache);
    } catch (error) {
      this.errors.set(cache, [{ code: 'cache_unavailable', path: cache, detail: diagnose(error).detail }]);
    }
  }
  private async cachedSegment(path: string, revision: string, maximum: number = LIMITS.segmentBytes): Promise<string | undefined> {
    const cache = this.cachePath(path);
    if (!await this.io.stat(cache)) return undefined;
    try {
      const value: unknown = JSON.parse(await this.readBounded(cache, LIMITS.cacheShardBytes));
      const parsed = z.strictObject({ revision: hashSchema, text: z.string() }).parse(value);
      if (parsed.revision !== revision || bytes(parsed.text) > maximum) return undefined;
      return path.includes('/Responses/') ? (hash(JSON.parse(parsed.text)) === revision ? parsed.text : undefined) :
        (textHash(parsed.text) === revision ? parsed.text : undefined);
    } catch { return undefined; }
  }
  private async preserveConflict(kind: 'event' | 'snapshot', id: string, variants: unknown[]): Promise<void> {
    const conflict = { schemaVersion: 1, kind: 'record.conflict', recordKind: kind, id, variants };
    const path = `${this.recordsRoot}/Conflicts/${hash(conflict)}.json`;
    if (!await this.io.stat(path)) await this.io.write(path, canonical(conflict));
    this.conflictFiles.set(path, { eventIds: kind === 'event' ? [id] : [], snapshotIds: kind === 'snapshot' ? [id] : [] });
  }
  async importFixture(raw: unknown): Promise<ImportResult> {
    return this.serial(async () => {
      if (!this.writerReady) throw new Error('Writer identity is not ready; storage is read-only');
      const encoded = canonical(raw);
      if (bytes(encoded) > LIMITS.bundleBytes) throw new Error('Fixture exceeds 2 MiB; original input remains intact');
      let fixture: EvidenceFixture;
      try { fixture = fixtureSchema.parse(raw); this.validateSizes(fixture); }
      catch (error) {
        const path = `${this.recordsRoot}/Imports/rejected-${textHash(encoded)}.json`;
        if (!await this.io.stat(path)) await this.io.write(path, encoded);
        this.errors.set(path, [diagnose(error, path)]); throw error;
      }
      const incomingEvents = new Map<string, LearningEvent>();
      const incomingSnapshots = new Map<string, Snapshot>();
      const result: ImportResult = { accepted: [], duplicates: [], conflicts: [] };
      for (const event of fixture.events) {
        const previous = incomingEvents.get(event.id);
        const existing = this.events.get(event.id) ?? [];
        if ((previous && hash(previous) !== hash(event)) || existing.some(e => e.contentHash !== hash(event)) || this.eventConflicts.has(event.id)) {
          const variants: unknown[] = [event];
          if (previous) variants.push(previous);
          else if (existing[0]) { const value = await this.readEvent(existing[0]); if (value) variants.push(value); }
          await this.preserveConflict('event', event.id, variants); result.conflicts.push(event.id);
        } else if (previous || existing.some(e => e.contentHash === hash(event))) result.duplicates.push(event.id);
        else result.accepted.push(event.id);
        incomingEvents.set(event.id, event);
      }
      for (const snapshot of fixture.snapshots) {
        const previous = incomingSnapshots.get(snapshot.id);
        const existing = this.snapshots.get(snapshot.id)?.[0];
        const sameSubmission = [...this.snapshotFiles.values()].find(s => s.submissionId === snapshot.submissionId && s.id !== snapshot.id) ??
          [...incomingSnapshots.values()].find(s => s.submissionId === snapshot.submissionId && s.id !== snapshot.id);
        if ((previous && hash(previous) !== hash(snapshot)) || (existing && existing.contentHash !== hash(snapshot)) ||
            sameSubmission || this.snapshotConflicts.has(snapshot.id)) {
          const old = previous ?? (existing ? await this.readSnapshotInternal(existing.id, false) : undefined);
          await this.preserveConflict('snapshot', snapshot.id, old ? [old, snapshot] : [snapshot]);
          if (sameSubmission) {
            await this.preserveConflict('snapshot', sameSubmission.id, [snapshot]); result.conflicts.push(sameSubmission.id);
          }
          result.conflicts.push(snapshot.id);
        }
        incomingSnapshots.set(snapshot.id, snapshot);
      }
      if (result.conflicts.length) {
        const path = `${this.recordsRoot}/Imports/conflict-${textHash(encoded)}.json`;
        if (!await this.io.stat(path)) await this.io.write(path, encoded);
        this.reindex(); this.projections.clear();
        return { accepted: [], duplicates: [...new Set(result.duplicates)].sort(), conflicts: [...new Set(result.conflicts)].sort() };
      }
      // Retain the validated import, including duplicate-only batches, for inspection.
      const importPath = `${this.recordsRoot}/Imports/${textHash(encoded)}.json`;
      if (!await this.io.stat(importPath)) await this.io.write(importPath, encoded);
      const id = newId(); result.transactionId = id;
      const journal = journalSchema.parse({ schemaVersion: 1, kind: 'transaction.pending', id, writerId: this.writerId,
        fixture: { ...fixture, events: [...incomingEvents.values()], snapshots: [...incomingSnapshots.values()] } });
      await this.io.write(`${this.recordsRoot}/Pending/${id}.json`, canonical(journal));
      try { await this.complete(journal); }
      finally { this.reindex(); this.projections.clear(); }
      return { ...result, accepted: [...new Set(result.accepted)].sort(), duplicates: [...new Set(result.duplicates)].sort() };
    });
  }
  private validateSizes(fixture: EvidenceFixture): void {
    for (const event of fixture.events) if (bytes(canonical(event)) > LIMITS.eventBytes) throw new Error('Event exceeds 32 KiB; no truncation');
    for (const snapshot of fixture.snapshots) if (bytes(canonical(snapshot)) > LIMITS.snapshotBytes) throw new Error('Snapshot exceeds 128 KiB; no truncation');
  }
  private async complete(journal: Journal): Promise<void> {
    this.validateSizes(journal.fixture);
    const snapshots: Commit['snapshots'] = [];
    const events: Commit['events'] = [];
    for (const snapshot of journal.fixture.snapshots) {
      const path = `${this.recordsRoot}/Responses/${snapshot.id}.json`;
      if (await this.io.stat(path)) {
        const old = snapshotSchema.parse(JSON.parse(await this.readBounded(path, LIMITS.snapshotBytes)));
        if (hash(old) !== hash(snapshot)) { await this.preserveConflict('snapshot', snapshot.id, [old, snapshot]); throw new Error('Recovery snapshot conflict'); }
      } else await this.io.write(path, canonical(snapshot));
      await this.loadPath(path); snapshots.push({ id: snapshot.id, contentHash: hash(snapshot) });
    }
    for (const event of journal.fixture.events) {
      const entries = this.events.get(event.id) ?? [];
      if (entries.some(e => e.contentHash !== hash(event)) || this.eventConflicts.has(event.id)) throw new Error('Recovery event conflict');
      if (!entries.some(e => e.contentHash === hash(event))) await this.appendEvent(event);
      events.push({ id: event.id, contentHash: hash(event) });
    }
    if (this.activePath) await this.cacheSegment(this.activePath, textHash(this.activeText), this.activeText);
    const commit = commitSchema.parse({ schemaVersion: 1, kind: 'transaction.commit', id: journal.id,
      writerId: journal.writerId, snapshots, events });
    const path = `${this.recordsRoot}/Commits/${journal.id}.json`;
    if (await this.io.stat(path)) {
      // A torn commit is kept untouched. The valid recovery commit uses a fresh ID.
      const raw = await this.readBounded(path, LIMITS.bundleBytes);
      if (raw !== canonical(commit)) {
        const recoveryPath = `${this.recordsRoot}/Commits/${newId()}.json`;
        const recoveryId = recoveryPath.split('/').pop()!.replace('.json', '');
        await this.io.write(recoveryPath, canonical({ ...commit, id: recoveryId }));
        await this.loadPath(recoveryPath);
      } else await this.loadPath(path);
    } else { await this.io.write(path, canonical(commit)); await this.loadPath(path); }
    this.reindex();
    await this.io.remove(`${this.recordsRoot}/Pending/${journal.id}.json`);
    this.errors.delete(`${this.recordsRoot}/Pending/${journal.id}.json`);
  }
  private async appendEvent(event: LearningEvent): Promise<void> {
    const line = `${canonical(event)}\n`;
    let segment = this.activePath ? this.segments.get(this.activePath) : undefined;
    if (this.activePath && segment) {
      const text = await this.readBounded(this.activePath, LIMITS.segmentBytes);
      if (textHash(text) !== segment.revision) {
        await this.loadPath(this.activePath); this.reindex();
        this.activePath = undefined; this.activeText = ''; segment = undefined;
        if (!this.writerReady) throw new Error('Writer conflict detected');
      }
    }
    if (!this.activePath || !segment?.writable || segment.records >= LIMITS.segmentRecords || segment.bytes + bytes(line) > LIMITS.segmentBytes) {
      if (this.activePath && this.activeText) await this.cacheSegment(this.activePath, textHash(this.activeText), this.activeText);
      const segmentId = newId();
      const path = `${this.recordsRoot}/Events/${this.writerId}/${segmentId}.jsonl`;
      await this.io.mkdir(`${this.recordsRoot}/Events/${this.writerId}`);
      await this.io.write(path, `${canonical({ schemaVersion: 1, kind: 'segment.header', writerId: this.writerId, runId: this.runId, segmentId })}\n`);
      this.activePath = path; await this.loadPath(path);
      this.activeText = await this.readBounded(path, LIMITS.segmentBytes);
    }
    const path = this.activePath!;
    await this.io.append(path, line);
    // Update the one segment and ID locator directly; rebuild global metadata once per batch.
    const active = this.segments.get(path)!;
    const entry = this.entry(event, path, active.records + 1);
    this.activeText += line;
    active.entries.push(entry); active.bytes += bytes(line); active.records++;
    active.revision = textHash(this.activeText);
    const entries = this.events.get(event.id) ?? []; entries.push(entry); this.events.set(event.id, entries);
  }
  async recover(): Promise<void> { return this.serial(() => this.recoverInternal()); }
  private async recoverInternal(): Promise<void> {
    for (const path of (await this.io.list(`${this.recordsRoot}/Pending`)).sort()) {
      try {
        const journal = journalSchema.parse(JSON.parse(await this.readBounded(path, LIMITS.bundleBytes)));
        if (path !== `${this.recordsRoot}/Pending/${journal.id}.json`) throw new Error('Journal path mismatch');
        if (journal.writerId !== this.writerId) throw new Error('Foreign writer journal retained for explicit recovery by that installation');
        await this.complete(journal);
      } catch (error) { this.errors.set(path, [{ code: 'pending_transaction', path, detail: diagnose(error).detail }]); }
    }
    this.reindex(); this.projections.clear();
  }
  private async readEvent(entry: EventEntry): Promise<LearningEvent | undefined> {
    if (!this.segments.has(entry.path)) return undefined;
    const text = await this.readBounded(entry.path, LIMITS.segmentBytes);
    const segment = this.segments.get(entry.path)!;
    if (textHash(text) !== segment.revision) {
      await this.loadPath(entry.path); this.reindex(); this.projections.clear();
      throw new Error('Segment revision changed during read; retry after refresh');
    }
    const raw = text.split('\n')[entry.line];
    if (!raw) return undefined;
    const event = eventSchema.parse(JSON.parse(raw));
    if (hash(event) !== entry.contentHash) throw new Error('Event locator revision mismatch');
    return event;
  }
  private async readSnapshotInternal(id: string, committed = true): Promise<Snapshot | undefined> {
    const entry = this.snapshots.get(id)?.[0] ?? [...this.snapshotFiles.values()].find(s => s.id === id);
    if (!entry || this.snapshotConflicts.has(id) || (committed && !this.committedSnapshots.has(`${id}:${entry.contentHash}`))) return undefined;
    const snapshot = snapshotSchema.parse(JSON.parse(await this.readBounded(entry.path, LIMITS.snapshotBytes)));
    if (hash(snapshot) !== entry.contentHash) {
      await this.loadPath(entry.path); this.reindex(); this.projections.clear();
      throw new Error('Snapshot revision changed during read; retry after refresh');
    }
    return snapshot;
  }
  async getSnapshot(id: string): Promise<Snapshot | undefined> { return this.serial(() => this.readSnapshotInternal(idSchema.parse(id))); }
  async getEvent(id: string): Promise<LearningEvent | undefined> {
    return this.serial(async () => {
      idSchema.parse(id);
      if (this.eventConflicts.has(id)) throw new Error('Event identity conflict');
      const entry = this.events.get(id)?.find(e => this.committedEvents.has(`${id}:${e.contentHash}`) && this.segments.get(e.path)?.eligible);
      return entry ? this.readEvent(entry) : undefined;
    });
  }
  private closure(seed: Iterable<string>, maximum = Infinity): Set<string> {
    const ids = new Set(seed), queue = [...ids];
    if (ids.size > maximum) throw new Error('mastery_dependency_bounds');
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]!;
      const refs = new Set(this.dependents.get(id));
      for (const entry of this.events.get(id) ?? []) {
        for (const ref of entry.eventRefs) refs.add(ref);
        if (entry.snapshotId) for (const ref of this.bySnapshot.get(entry.snapshotId) ?? [])
          if (this.events.get(ref)?.some(e => e.kind === 'response.invalidated' || e.kind === 'response.submitted')) refs.add(ref);
      }
      for (const ref of refs) if (!ids.has(ref)) {
        if (ids.size >= maximum) throw new Error('mastery_dependency_bounds');
        ids.add(ref); queue.push(ref);
      }
    }
    return ids;
  }
  private async projectionFor(ids: Set<string>, catalog: CatalogIndex,
    capture?: { events: LearningEvent[]; snapshots: Snapshot[] }, maximum = Infinity): Promise<EvidenceProjection> {
    const events: LearningEvent[] = [];
    const snapshotIds = new Set<string>();
    // Keep at most one raw segment buffer while processing selected locators.
    const groups = new Map<string, EventEntry[]>();
    for (const id of [...ids].sort()) for (const entry of this.events.get(id) ?? []) {
      if (!this.committedEvents.has(`${id}:${entry.contentHash}`) || !this.segments.get(entry.path)?.eligible) continue;
      const group = groups.get(entry.path) ?? []; group.push(entry); groups.set(entry.path, group);
    }
    for (const [path, entries] of groups) {
      const text = await this.readBounded(path, LIMITS.segmentBytes);
      if (textHash(text) !== this.segments.get(path)?.revision) {
        await this.loadPath(path); this.reindex(); this.projections.clear();
        throw new Error('Segment changed during projection; retry');
      }
      const lines = text.split('\n');
      for (const entry of entries) {
        const event = eventSchema.parse(JSON.parse(lines[entry.line]!));
        if (hash(event) !== entry.contentHash) throw new Error('Event index hash mismatch');
        if (events.length >= maximum) throw new Error('mastery_dependency_bounds');
        events.push(event); if (entry.snapshotId) snapshotIds.add(entry.snapshotId);
      }
    }
    const snapshots: Snapshot[] = [];
    const queue = [...snapshotIds];
    for (let i = 0; i < queue.length; i++) {
      if (queue.length > maximum) throw new Error('mastery_dependency_bounds');
      const snapshot = await this.readSnapshotInternal(queue[i]!);
      if (snapshot) {
        snapshots.push(snapshot);
        if (snapshot.previousSnapshotId && !snapshotIds.has(snapshot.previousSnapshotId)) {
          snapshotIds.add(snapshot.previousSnapshotId); queue.push(snapshot.previousSnapshotId);
        }
      }
    }
    if (capture) { capture.events = events; capture.snapshots = snapshots; }
    return replay({ catalog, events, snapshots,
      conflictingEventIds: new Set([...this.eventConflicts].filter(id => ids.has(id))),
      conflictingSnapshotIds: new Set([...this.snapshotConflicts].filter(id => snapshotIds.has(id))) });
  }
  async project(competencyId: string, catalog: CatalogIndex): Promise<EvidenceProjection> {
    return this.serial(async () => {
      idSchema.parse(competencyId);
      const key = `full:${competencyId}`, cached = this.projections.get(key);
      if (cached?.catalogRevision === catalog.revision) return cached.value;
      const ids = this.closure(this.byCompetency.get(competencyId) ?? []);
      const value = await this.projectionFor(ids, catalog);
      await this.checkpoint(key, ids, value);
      this.remember(key, catalog, value);
      return value;
    });
  }
  async fullReplay(catalog: CatalogIndex): Promise<EvidenceProjection> {
    return this.serial(() => this.projectionFor(new Set(this.events.keys()), catalog));
  }
  private remember(key: string, catalog: CatalogIndex, value: EvidenceProjection): void {
    this.projections.delete(key); this.projections.set(key, { catalogRevision: catalog.revision, value });
    while (this.projections.size > LIMITS.projectionCacheEntries) this.projections.delete(this.projections.keys().next().value!);
  }
  private async checkpoint(key: string, ids: Set<string>, value: EvidenceProjection): Promise<void> {
    const sources = new Map<string, string>();
    for (const id of ids) for (const entry of this.events.get(id) ?? []) {
      const segment = this.segments.get(entry.path); if (segment) sources.set(entry.path, segment.revision);
    }
    const path = `${this.recordsRoot}/Cache/Projections/${hash(key)}.json`;
    const text = canonical({ schemaVersion: 1, kind: 'projection.checkpoint', key, policyVersion: value.policyVersion,
      definitionRevision: value.definitionRevision, inputHash: value.inputHash, revision: value.revision,
      eventIds: [...ids].sort(), segments: [...sources].sort(([a], [b]) => a.localeCompare(b)) });
    try {
      if (bytes(text) > LIMITS.cacheShardBytes) throw new Error('Checkpoint exceeds derived shard limit');
      await this.io.write(path, text); this.errors.delete(path);
    } catch (error) { this.errors.set(path, [{ code: 'cache_unavailable', path, detail: diagnose(error).detail }]); }
  }
  async observations(competencyId: string, catalog: CatalogIndex, limit: number = LIMITS.queryRecords): Promise<EvidenceProjection & { coverage: string }> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 256) throw new Error('Query limit must be 1..256');
    return this.serial(async () => {
      idSchema.parse(competencyId);
      const full = this.projections.get(`full:${competencyId}`);
      if (full?.catalogRevision === catalog.revision)
        return { ...full.value, observations: full.value.observations.filter(o => o.competencyId === competencyId).slice(-limit), coverage: 'full_target_cached' };
      const key = `recent:${competencyId}:${limit}`, cached = this.projections.get(key);
      if (cached?.catalogRevision === catalog.revision)
        return { ...cached.value, observations: cached.value.observations.filter(o => o.competencyId === competencyId).slice(-limit), coverage: 'recent_with_dependencies' };
      const entries = [...(this.byCompetency.get(competencyId) ?? [])].flatMap(id => {
        const values = (this.events.get(id) ?? []).filter(e => e.kind === 'assessment.recorded' &&
          this.committedEvents.has(`${id}:${e.contentHash}`) && this.segments.get(e.path)?.eligible)
          .sort((a, b) => a.contentHash.localeCompare(b.contentHash));
        return values[0] ? [values[0]] : [];
      }).sort((a, b) => (a.assessedAt ?? '').localeCompare(b.assessedAt ?? '') || a.id.localeCompare(b.id));
      const ids = this.closure(entries.slice(-limit).map(e => e.id));
      const value = await this.projectionFor(ids, catalog);
      await this.checkpoint(key, ids, value); this.remember(key, catalog, value);
      return { ...value, observations: value.observations.filter(o => o.competencyId === competencyId).slice(-limit), coverage: 'recent_with_dependencies' };
    });
  }
  /** Bounded fresh reads for mastery. Never upgrades a sliced projection-cache label
   * into complete evidence; dependency assessments are retained, not sliced again. */
  async assessmentWindow(competencyId: string, catalog: CatalogIndex, limit = 32): Promise<MasteryEvidenceWindow> {
    if (!Number.isInteger(limit) || limit < 1 || limit > MASTERY_LIMITS.queryAssessments) throw new Error('mastery_query_bounds');
    return this.serial(async () => {
      idSchema.parse(competencyId);
      const definitionRevision = catalog.revision;
      const entries = [...(this.byCompetency.get(competencyId) ?? [])].map(id =>
        [...this.events.get(id)!].sort((a, b) => a.contentHash.localeCompare(b.contentHash))[0]!)
        .sort((a, b) => (a.assessedAt ?? '').localeCompare(b.assessedAt ?? '') || a.id.localeCompare(b.id));
      const selected = entries.slice(-limit).map(e => e.id), ids = this.closure(selected, MASTERY_LIMITS.dependencyRecords);
      const capture: { events: LearningEvent[]; snapshots: Snapshot[] } = { events: [], snapshots: [] };
      const projection = await this.projectionFor(ids, catalog, capture, MASTERY_LIMITS.dependencyRecords);
      if (catalog.revision !== definitionRevision) throw new Error('mastery_definitions_changed_during_read');
      const observations = projection.observations.filter(o => o.competencyId === competencyId);
      const included = observations.map(o => o.eventId).sort();
      const withheld = entries.filter(e => ids.has(e.id) && !included.includes(e.id)).map(e => e.id).sort();
      const omitted = entries.filter(e => !ids.has(e.id)).length;
      const diagnosticCodes = [...new Set(this.diagnostics().filter(d => d.code !== 'cache_unavailable').map(d => d.code))].sort();
      return { competencyId, projection, ...capture, coverage: { scope: 'currently_indexed_target', limit,
        indexedAssessments: entries.length, selectedEventIds: selected.sort(), includedEventIds: included,
        omittedAssessments: omitted, withheldEventIds: withheld, diagnosticCodes,
        complete: omitted === 0 && !withheld.length && !diagnosticCodes.length,
        earliestAssessedAt: observations[0]?.assessedAt ?? null, latestAssessedAt: observations.at(-1)?.assessedAt ?? null } };
    });
  }
  async exportSession(sessionId: string): Promise<EvidenceFixture[]> {
    return this.serial(async () => {
      idSchema.parse(sessionId);
      const results: EvidenceFixture[] = [];
      let batch: EvidenceFixture = { schemaVersion: 1, kind: 'evidence.fixture', events: [], snapshots: [] };
      const dependencies = new Map<string, Snapshot>();
      for (const id of [...(this.bySession.get(sessionId) ?? [])].sort()) {
        const entries = this.events.get(id) ?? [];
        if (this.eventConflicts.has(id)) throw new Error('Conflicting event IDs; export audit files directly before resolving');
        const entry = entries.find(e => this.committedEvents.has(`${id}:${e.contentHash}`) && this.segments.get(e.path)?.eligible);
        if (!entry) throw new Error('Incomplete transaction; export retained raw files for recovery');
        const event = await this.readEvent(entry); if (!event) throw new Error('Missing event');
        let snapshot: Snapshot | undefined;
        if (entry.snapshotId) {
          snapshot = await this.readSnapshotInternal(entry.snapshotId);
          if (!snapshot) throw new Error('Unresolved snapshot; repair before validated export');
          let previousId = snapshot.previousSnapshotId;
          const seen = new Set<string>([snapshot.id]);
          while (previousId) {
            if (seen.has(previousId)) throw new Error('Snapshot ancestry cycle; export retained raw records for inspection');
            seen.add(previousId);
            const previous = await this.readSnapshotInternal(previousId);
            if (!previous) throw new Error('Unresolved ancestor snapshot; repair before validated export');
            dependencies.set(previous.id, previous); previousId = previous.previousSnapshotId;
          }
        }
        const candidate = { ...batch, events: [...batch.events, event],
          snapshots: snapshot && !batch.snapshots.some(s => s.id === snapshot!.id) ? [...batch.snapshots, snapshot] : batch.snapshots };
        if (candidate.events.length > LIMITS.batchRecords || candidate.snapshots.length > 16 || bytes(canonical(candidate)) > LIMITS.bundleBytes) {
          results.push(fixtureSchema.parse(batch));
          batch = { schemaVersion: 1, kind: 'evidence.fixture', events: [event], snapshots: snapshot ? [snapshot] : [] };
        } else batch = candidate;
      }
      if (batch.events.length || batch.snapshots.length) results.push(fixtureSchema.parse(batch));
      // Ancestors may have no session event of their own. Export them in bounded
      // snapshot-only fixtures so replay after importing every file can resolve lineage.
      const already = new Set(results.flatMap(f => f.snapshots.map(s => s.id)));
      let ancestors: Snapshot[] = [];
      for (const snapshot of [...dependencies.values()].sort((a, b) => a.id.localeCompare(b.id))) if (!already.has(snapshot.id)) {
        const candidate = { schemaVersion: 1, kind: 'evidence.fixture', events: [], snapshots: [...ancestors, snapshot] };
        if (ancestors.length >= 16 || bytes(canonical(candidate)) > LIMITS.bundleBytes) {
          results.unshift(fixtureSchema.parse({ schemaVersion: 1, kind: 'evidence.fixture', events: [], snapshots: ancestors })); ancestors = [];
        }
        ancestors.push(snapshot);
      }
      if (ancestors.length) results.unshift(fixtureSchema.parse({ schemaVersion: 1, kind: 'evidence.fixture', events: [], snapshots: ancestors }));
      return results;
    });
  }
}
