import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MemoryIO } from './support/memory';
import { auditLessons, exerciseLessons, fingerprints } from '../tools/phase2/acceptance-run';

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
