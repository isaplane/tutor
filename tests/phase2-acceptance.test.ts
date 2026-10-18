import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MemoryIO, setup } from './support/memory';
import { auditLessons, exerciseLessons, fingerprints } from '../tools/phase2/acceptance-run';
import { CatalogRepository } from '../src/core/catalog';
import { LessonService } from '../src/core/lessons';
import { LessonStore } from '../src/storage/lessons';
import { exampleSession } from '../src/domain-packs/examples';

test('Phase 2 report checks real persisted IDs/counts/status/output and leaves prior files intact', async () => {
  const io = new MemoryIO(); io.files.set('Learning/Existing.md', 'Keep authored history\n');
  const baseline = await fingerprints(io, 'Learning');
  const result = await exerciseLessons(io, 'MockLessonAcceptance/test');
  assert.equal(result.sessions.length, 2); assert.equal(result.checks.length, 4);
  assert.ok(result.foundationPreservation.files > 12); assert.equal(result.foundationPreservation.status, 'effective');
  assert.deepEqual(await fingerprints(io, 'Learning'), baseline);
  const rows = await auditLessons(io, 'MockLessonAcceptance/test');
  assert.equal(rows.length, 3); assert.ok(rows.some(r => r.hasCancelledDraft));
  const path = result.sessions[0]!.path, source = await io.read(path), before = new Map(io.files);
  const copied = await auditLessons(io, 'MockLessonAcceptance/test', source);
  assert.equal(copied.filter(r => r.exactCopiedBufferChecked).length, 1);
  assert.deepEqual(io.files, before, 'Audit is strictly read-only');
  io.files.set(path, source.replace('Exact statistics answer', 'Altered statistics answer'));
  const changed = new Map(io.files);
  await assert.rejects(auditLessons(io, 'MockLessonAcceptance/test'), error => {
    assert.ok(error instanceof Error && /differs/.test(error.message));
    const issue = (error as Error & { auditIssue: Record<string, unknown> }).auditIssue;
    assert.equal(issue.code, 'submitted_input_changed_without_invalidation');
    assert.equal(issue.sessionId, result.sessions[0]!.sessionId);
    assert.equal(issue.path, path); assert.equal(issue.turn, 1); assert.equal(issue.status, 'completed');
    assert.equal(issue.exerciseChanged, false); assert.equal(issue.answerChanged, true);
    assert.equal(issue.lineEndingsOnly, false); assert.equal(issue.source, 'saved-note');
    assert.ok(!JSON.stringify(issue).includes('Altered statistics answer'));
    return true;
  });
  assert.deepEqual(io.files, changed, 'A failed audit also preserves every file');
  io.files.set(path, source.replace(/\n/g, '\r\n'));
  await assert.rejects(auditLessons(io, 'MockLessonAcceptance/test'), error => {
    assert.equal((error as Error & { auditIssue: { lineEndingsOnly: boolean } }).auditIssue.lineEndingsOnly, true);
    return true;
  });
});

test('legacy audit preserves explicit attempt history when the shared answer region has a newer response', async () => {
  const c = await setup('language'), store = new LessonStore(c.io, 'Learning');
  const service = new LessonService(store, c.ledger, new CatalogRepository(c.io, c.catalog, 'Learning'));
  const lesson = exampleSession('language'), path = await service.start(lesson, 'language', 'legacy');
  const firstState = (await store.load(lesson.id))!.state;
  c.io.files.set(path, (await c.io.read(path)).replace(`<!-- tutor:answer:${firstState.turnId}:start -->\n\n`,
    `<!-- tutor:answer:${firstState.turnId}:start -->\nFirst answer\n`));
  await service.submit(lesson.id);
  const first = (await store.load(lesson.id))!.state.attempt!;
  // An intentional repeat of the same answer does not invalidate the first snapshot.
  await service.submit(lesson.id, undefined, true);
  c.io.files.set(path, (await c.io.read(path)).replace('\nFirst answer\n', '\nRevised answer\n'));
  await service.audit(lesson.id);
  await service.submit(lesson.id, undefined, true);
  await service.lifecycle(lesson.id, 'completed');
  const latest = (await store.load(lesson.id))!.state.attempt!;
  assert.notEqual(first.snapshot.id, latest.snapshot.id);
  assert.deepEqual(await c.ledger.getSnapshot(first.snapshot.id), first.snapshot);
  const source = await c.io.read(path), before = new Map(c.io.files);
  const rows = await auditLessons(c.io, 'Learning', source);
  assert.equal(rows.length, 1); assert.equal(rows[0]!.attempts, 3);
  assert.equal(rows[0]!.historicalLegacyAttempts, 2);
  assert.equal(rows[0]!.historicalLegacyInputDifferences, 2);
  assert.deepEqual(c.io.files, before, 'Historical attempts are audited without repairing or rewriting records');
  // Historical tutor output is still checked against that attempt's stored draft.
  const block = `<!-- tutor:output:${first.snapshot.submissionId}:start -->`;
  c.io.files.set(path, source.replace(block, `${block}\nChanged historical reply`));
  await assert.rejects(auditLessons(c.io, 'Learning', await c.io.read(path)), /output was edited/);
  c.io.files.set(path, source.replace('\nRevised answer\n', '\nUnexpected latest edit\n'));
  await assert.rejects(auditLessons(c.io, 'Learning', await c.io.read(path)), error => {
    const issue = (error as Error & { auditIssue: Record<string, unknown> }).auditIssue;
    assert.equal(issue.isCurrentAttempt, true); assert.equal(issue.currentSnapshotId, latest.snapshot.id);
    assert.equal(issue.snapshotId, latest.snapshot.id); assert.equal(issue.attempts, 3);
    return true;
  });
});
