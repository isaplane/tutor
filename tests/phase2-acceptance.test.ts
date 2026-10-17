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
  await assert.rejects(auditLessons(io, 'MockLessonAcceptance/test'), /differs/);
});
