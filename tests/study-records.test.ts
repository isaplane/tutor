import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { entityFromNote, updateOwned } from '../src/core/catalog';
import { studyAreaSchema, studySourceSchema } from '../src/core/schemas';
import { STUDY_LIMITS, studyApprovalSchema, studyPolicySchema, studyProposalSchema, studyRunSchema, studyRunTransition } from '../src/core/study-records';
import { StudyRecordIndex } from '../src/storage/study';
import { approvedLesson, studyFixture, studyTime } from './support/study';

test('area editing preserves CRLF, unrelated YAML, authored text and stable identity after a rename', async () => {
  const f = await studyFixture(), before = await f.areas.read(f.areaId);
  const text = f.io.files.get(before.path)!.replace('tutor:', '# comment\ncustom: "quoted" # keep\ntutor:')
    .replace('---\n\n# My', 'other: [x, y] # after\n---\n\n# My').replaceAll('\n', '\r\n');
  const path = 'Learning/Study Areas/Renamed by learner.md';
  f.io.files.delete(before.path); f.catalog.update(before.path); f.io.files.set(path, text); f.catalog.update(path, text);
  const edit = await f.areas.read(f.areaId);
  await f.areas.edit(edit, { name: 'Updated area', brief: edit.area.brief, status: 'active', sources: [] });
  const saved = f.io.files.get(path)!;
  assert.ok(saved.includes('# comment\r\ncustom: "quoted" # keep\r\n'));
  assert.ok(saved.endsWith('other: [x, y] # after\r\n---\r\n\r\n# My study notes\r\n\r\nKeep this authored text.\r\n'));
  assert.equal(entityFromNote(saved)?.id, f.areaId);
  f.io.files.set(path, `${saved}Concurrent body edit`);
  await assert.rejects(f.areas.edit(await f.areas.read(f.areaId).then(read => ({ ...read, textHash: hash(saved) })),
    { name: 'Do not overwrite', brief: edit.area.brief, status: 'active', sources: [] }), /conflict/);
  assert.equal(f.io.files.get(path), `${saved}Concurrent body edit`);
});

test('study areas page by 32, diagnose duplicated IDs and reject future schemas without rewriting notes', async () => {
  const f = await studyFixture();
  for (let i = 0; i < 34; i++) await f.areas.create({ name: `Area ${i}`, brief: 'Learn this subject', status: 'active', sources: [] });
  assert.equal(f.areas.page().items.length, 32); assert.equal(f.areas.page(32).items.length, 3);
  const { area, path } = await f.areas.read(f.areaId), text = f.io.files.get(path)!;
  f.catalog.update('Learning/Copied area.md', text);
  await assert.rejects(f.areas.read(f.areaId), /unavailable/);
  assert.ok(f.catalog.problemsFor(f.areaId).some(d => d.code === 'catalog_id_conflict'));
  f.catalog.update('Learning/Copied area.md');
  const future = text.replace('schemaVersion: 1', 'schemaVersion: 99');
  f.catalog.update(path, future);
  assert.ok(f.catalog.diagnostics().some(d => d.code === 'unknown_schema_version'));
  assert.throws(() => updateOwned(future, area)); assert.equal(f.io.files.get(path), text);
});

test('study contracts reject traversal, duplicate sources, UTF-8 overflow and invented approval or evidence fields', async () => {
  const f = await studyFixture(true), { area } = await f.areas.read(f.areaId), source = area.sources[0]!;
  for (const path of ['/outside.md', '../outside.md', '.obsidian/config.md', 'A/../B.md', 'A\\B.md', 'A:N.md', 'A/CON.md', 'x.pdf'])
    assert.equal(studySourceSchema.safeParse({ ...source, path }).success, false);
  for (const changes of [{ brief: '🌳'.repeat(1025) }, { sources: [source, source] }, { mastery: 'complete' },
    { currentRun: { id: newId(), hash: hash('run') } }, { schemaVersion: 2 }])
    assert.equal(studyAreaSchema.safeParse({ ...area, ...changes }).success, false);
  const ref = await f.service.draftOutline(f.areaId, f.outline), proposal = (await f.store.proposal(ref.id))!;
  assert.equal(proposal.input.sources[0]!.excerpt, f.sourceText);
  for (const changes of [{ schemaVersion: 9 }, { id: '../bad' }, { evidenceCommitted: true }, { provenance: 'model' },
    { input: { ...proposal.input, areaHash: hash('wrong') } }, { citations: [newId()] }])
    assert.equal(studyProposalSchema.safeParse({ ...proposal, ...changes }).success, false);
  const wrong = structuredClone(proposal); wrong.input.sources[0]!.excerpt += '!';
  assert.equal(studyProposalSchema.safeParse(wrong).success, false);
});

test('immutable draft revisions preserve older bytes, retain learner-edit provenance and stop after decline', async () => {
  const f = await studyFixture(), initial = await f.service.draftOutline(f.areaId, f.outline), bytesBefore = new Map(f.io.files);
  const edit = structuredClone(f.outline); edit.units[0]!.title = 'Compare real sites';
  const revised = await f.service.revise(initial, edit);
  assert.equal((await f.store.proposal(initial.id))!.provenance, 'learner_edit');
  assert.equal(hash(await f.store.proposal(initial.id, initial.hash)), initial.hash);
  for (const [path, text] of bytesBefore) assert.equal(f.io.files.get(path), text);
  await assert.rejects(f.service.approve(initial), /draft_stale/);
  await f.service.decline(revised);
  await assert.rejects(f.service.approve(revised), /draft_stale/);
  assert.equal((await f.store.proposal(initial.id))!.status, 'declined');
  assert.equal(f.catalog.entities().filter(e => e.kind !== 'study_area').length, 0);
});

test('bounded proposal histories reject forks, missing parents, unknown files and dishonest hashes', async () => {
  for (const fault of ['fork', 'missing', 'unknown', 'hash', 'future', 'noncanonical', 'oversize']) {
    const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline);
    const p = (await f.store.proposal(ref.id))!, folder = `Learning/Records/StudyPlanning/${p.id}`;
    const next = studyProposalSchema.parse({ ...p, revision: 1, previous: hash(p), provenance: 'learner_edit' });
    if (fault === 'fork') {
      const other = { ...next, createdAt: '2026-11-16T12:00:01.000Z' };
      f.io.files.set(`${folder}/State/${hash(next)}.json`, canonical(next)); f.io.files.set(`${folder}/State/${hash(other)}.json`, canonical(other));
    } else if (fault === 'missing') {
      f.io.files.delete(`${folder}/Start.json`); f.io.files.set(`${folder}/State/${hash(next)}.json`, canonical(next));
    } else if (fault === 'unknown') f.io.files.set(`${folder}/Conflict copy.json`, canonical(p));
    else if (fault === 'hash') f.io.files.set(`${folder}/State/${hash('wrong')}.json`, canonical(next));
    else if (fault === 'future') f.io.files.set(`${folder}/Start.json`, canonical({ ...p, schemaVersion: 2 }));
    else if (fault === 'noncanonical') f.io.files.set(`${folder}/Start.json`, JSON.stringify(p, null, 2));
    else f.io.files.set(`${folder}/Start.json`, ' '.repeat(STUDY_LIMITS.recordBytes + 1));
    const frozen = new Map(f.io.files);
    await assert.rejects(f.store.proposal(p.id)); await assert.rejects(f.service.approve(ref));
    assert.deepEqual(f.io.files, frozen);
  }
});

test('serialized proposal bytes and per-proposal checkpoint caps fail explicitly without pruning', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline);
  let p = (await f.store.proposal(ref.id))!;
  const oversized = structuredClone(p);
  if (oversized.kind !== 'study.outline-proposal') throw new Error();
  oversized.outline.units = Array.from({ length: 16 }, () => ({ ...f.outline.units[0]!, id: newId(), objective: '\u0000'.repeat(4096) }));
  assert.equal(studyProposalSchema.safeParse(oversized).success, false);
  for (let i = 1; i < STUDY_LIMITS.revisions; i++) {
    p = studyProposalSchema.parse({ ...p, revision: i, previous: hash(p), provenance: 'learner_edit' }); await f.store.saveProposal(p);
  }
  const frozen = new Map(f.io.files);
  await assert.rejects(f.store.saveProposal({ ...p, revision: 32, previous: hash(p) })); assert.deepEqual(f.io.files, frozen);
});

test('approval and policy records bind exact proposal, note bytes, fixed passing rules and provenance', async () => {
  const f = await studyFixture(); await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const approval = await f.service.selectedOutline(f.areaId), binding = approval.policies[0]!;
  assert.equal(studyPolicySchema.safeParse({ ...binding, acceptedConfidence: ['low', 'high'] }).success, false);
  assert.equal(studyPolicySchema.safeParse({ ...binding, minimumSuccesses: 1 }).success, false);
  assert.equal(studyApprovalSchema.safeParse({ ...approval, slot: hash('wrong') }).success, false);
  const tampered = structuredClone(approval); tampered.definitionNotes[0]!.text += 'Hidden replacement';
  assert.equal(studyApprovalSchema.safeParse(tampered).success, false);
  const wrong = structuredClone(approval); wrong.policies[0]!.competencyHash = hash('wrong');
  assert.equal(studyApprovalSchema.safeParse(wrong).success, false);
});

test('planned run state keeps one session, bounded answers, pinned activity identities and terminal state', async () => {
  const f = await studyFixture(); await approvedLesson(f); const ref = await f.service.prepareRun(f.areaId), ready = (await f.store.run(ref.id))!;
  let run = studyRunSchema.parse({ ...ready, status: 'active', revision: 1, previous: hash(ready),
    activities: ready.activities.map((a, i) => ({ ...a, status: i === 0 ? 'active' : 'ready' })) });
  await f.store.saveRun(run);
  assert.throws(() => studyRunTransition({ ...run, sessionId: newId() }, ready), /transition/);
  assert.throws(() => studyRunTransition({ ...run, lesson: { ...run.lesson, hash: hash('different') } }, ready), /transition/);
  for (let i = 1; i <= 8; i++) {
    run = studyRunSchema.parse({ ...run, revision: run.revision + 1, previous: hash(run),
      activities: run.activities.map((a, index) => ({ ...a, submissions: index === 0 ? i : 0 })) }); await f.store.saveRun(run);
  }
  assert.equal(studyRunSchema.safeParse({ ...run, activities: [{ ...run.activities[0], submissions: 9 }] }).success, false);
  const done = studyRunSchema.parse({ ...run, revision: run.revision + 1, previous: hash(run), status: 'finished',
    activities: run.activities.map((a, i) => ({ ...a, status: i === 0 ? 'finished' : 'skipped' })) });
  await f.store.saveRun(done);
  assert.throws(() => studyRunTransition({ ...done, revision: done.revision + 1, previous: hash(done), status: 'active' }, done));
  assert.equal((await f.store.run(ref.id))!.sessionId, ready.sessionId);
  assert.equal(f.catalog.entities().filter(e => e.kind === 'session').length, 0);
  await assert.rejects(f.service.executableRun(f.areaId), /not_executable/);
});

test('study record list metadata is paged and never authorizes invalid or future data', async () => {
  const f = await studyFixture(), index = new StudyRecordIndex(), ref = await f.service.draftOutline(f.areaId, f.outline);
  const p = (await f.store.proposal(ref.id))!;
  for (let i = 0; i < 35; i++) index.update(`draft-${i}`, canonical({ ...p, id: newId(), createdAt: studyTime }));
  index.update('future', canonical({ ...p, schemaVersion: 99 }));
  assert.equal(index.page(f.areaId, p.kind).items.length, 32);
  assert.equal(index.page(f.areaId, p.kind, 32).items.length, 3);
  assert.equal(index.page(f.areaId, p.kind).invalidFiles, 1);
  index.update('future'); assert.equal(index.page(f.areaId, p.kind).invalidFiles, 0);
  index.update('copy-a', canonical(p)); index.update('copy-b', canonical(p));
  assert.equal(index.page(f.areaId, p.kind).conflicts, 1);
  index.update('copy-b'); assert.equal(index.page(f.areaId, p.kind).conflicts, 0);
  await assert.rejects(f.service.selectedOutline(f.areaId), /not_selected/);
});
