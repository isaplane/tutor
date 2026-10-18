import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exerciseGptFixtures, auditGptLessons, fingerprints } from '../tools/phase3/acceptance-run';
import { MemoryIO } from './support/memory';

test('Phase 3 fixture reports compare exact snapshots/context and preserve prior roots; saved-data audit stays read-only', async () => {
  const io = new MemoryIO(); io.files.set('Learning/Existing.md', 'Prior authored note\r\n');
  const before = await fingerprints(io, 'Learning'), root = 'GptIntegrationFixtures/test';
  const report = await exerciseGptFixtures(io, root);
  assert.equal(report.modelRequests, 0); assert.equal(report.syntheticTurns, 3);
  assert.ok(report.originalFixtureFilesPreserved > 0); assert.equal(report.sessions[0]?.submissions, 3);
  assert.deepEqual(await fingerprints(io, 'Learning'), before);
  const files = new Map(io.files), source = io.files.get(report.sessions[0]!.path)!;
  assert.equal((await auditGptLessons(io, root, source)).copiedBufferCompared, true);
  await assert.rejects(auditGptLessons(io, root, source.replace('Exact α🙂 answer', 'Changed answer')), /Copied Source/);
  assert.deepEqual(io.files, files);
});
