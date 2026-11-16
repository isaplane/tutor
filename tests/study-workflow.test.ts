import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, hash, newId } from '../src/core/canonical';
import { createNote, updateOwned } from '../src/core/catalog';
import { approvalRef, studyApprovalSchema, studyCommit, studyRef } from '../src/core/study-records';
import type { LessonProposal, StudyApproval } from '../src/core/study-records';
import { approvedLesson, generatedOutline, studyFixture } from './support/study';

async function acceptedIntent(f: Awaited<ReturnType<typeof studyFixture>>): Promise<StudyApproval> {
  const path = [...f.io.files.keys()].find(path => path.endsWith('/Intent.json'));
  assert.ok(path); return studyApprovalSchema.parse(JSON.parse(f.io.files.get(path)!));
}

test('generated outline remains private until explicit local approval; current policy uses saved learning settings', async () => {
  const f = await studyFixture(true), initial = new Map(f.io.files);
  const draft = await f.service.draftOutline(f.areaId, f.outline);
  assert.equal(f.catalog.entities().length, 1);
  await assert.rejects(f.service.selectedPolicy(f.areaId, f.outline.policies[0]!.competencyId));
  for (const [path, text] of initial) assert.equal(f.io.files.get(path), text);
  const ref = await f.service.approve(draft), selected = await f.reopen().selectedOutline(f.areaId);
  assert.deepEqual(approvalRef(selected), ref); assert.equal(f.catalog.entities().length, 4);
  assert.equal(f.io.files.get(f.source), f.sourceText);
  assert.ok((await f.store.approval(f.areaId, ref)).committed);
  assert.equal((await f.areas.read(f.areaId)).area.lesson, undefined);
  assert.ok([...f.io.files.keys()].every(path => !/Records\/(Events|Assessments|Responses|Lessons)\//.test(path)));
  const skill = f.outline.policies[0]!.competencyId;
  assert.equal((await f.service.selectedPolicy(f.areaId, skill)).minimumSuccesses, 3);
  f.preferences.defaults.minimumSuccesses = 5;
  assert.equal((await f.service.selectedPolicy(f.areaId, skill)).minimumSuccesses, 5);
  assert.equal((await f.service.selectedPolicy(f.areaId, skill)).version, 'mastery-policy.v2');
});

for (const changed of ['brief', 'source', 'settings', 'reused_definition', 'typed_prerequisite'] as const) {
  test(`approval refuses changed ${changed} using current definitions, sources, graph and settings`, async () => {
    const f = await studyFixture(true);
    if (changed === 'reused_definition' || changed === 'typed_prerequisite') {
      for (const d of f.outline.definitions) { await f.notes.create(d.entity, 'Original authored definition\n'); d.mode = 'reuse'; }
    }
    const ref = await f.service.draftOutline(f.areaId, f.outline);
    if (changed === 'brief') {
      const read = await f.areas.read(f.areaId);
      f.io.files.set(read.path, updateOwned(f.io.files.get(read.path)!, { ...read.area, brief: 'Different learning scope' }));
    } else if (changed === 'source') f.io.files.set(f.source, `${f.sourceText}A new source paragraph`);
    else if (changed === 'settings') f.preferences.defaults.minimumSpacingHours = 24;
    else if (changed === 'reused_definition') {
      const d = f.outline.definitions.find(d => d.entity.kind === 'competency')!, path = f.catalog.path(d.entity.id)!;
      f.io.files.set(path, updateOwned(f.io.files.get(path)!, { ...d.entity, description: 'Changed meaning' }));
    } else {
      const id = newId(), skill = f.outline.policies[0]!.competencyId, missing = newId();
      await f.notes.create({ schemaVersion: 1, kind: 'edge', id, createdAt: '2026-11-16T12:00:00.000Z',
        updatedAt: '2026-11-16T12:00:00.000Z', type: 'prerequisite_of', from: { kind: 'competency', id: missing }, to: { kind: 'competency', id: skill } }, '');
    }
    const before = new Map(f.io.files);
    await assert.rejects(f.service.approve(ref)); assert.deepEqual(f.io.files, before);
    assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
  });
}

test('local learner revision can review a changed brief without pretending the earlier proposal saw it', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline), read = await f.areas.read(f.areaId);
  await f.areas.edit(read, { name: read.area.name, brief: 'Focus on coastal streets', sources: [], status: 'active' });
  await assert.rejects(f.service.approve(ref), /stale/);
  const next = await f.service.revise(ref, f.outline), proposal = (await f.store.proposal(next.id))!;
  assert.equal(proposal.provenance, 'learner_edit'); assert.equal(proposal.input.area.brief, 'Focus on coastal streets');
  assert.equal((await f.store.proposal(ref.id, ref.hash))!.input.area.brief, read.area.brief);
  await f.service.approve(next);
});

test('invalid graphs, wrong domains and implicit policy thresholds cannot enter an outline', async () => {
  for (const fault of ['cycle', 'missing', 'domain', 'rubric', 'contexts', 'extra_skill', 'duplicate', 'goal_reference']) {
    const f = await studyFixture(), outline = f.outline, skill = outline.definitions.find(d => d.entity.kind === 'competency')!;
    if (skill.entity.kind !== 'competency') throw new Error();
    if (fault === 'cycle') skill.entity.prerequisiteIds = [skill.entity.id];
    else if (fault === 'missing') skill.entity.prerequisiteIds = [newId()];
    else if (fault === 'domain') skill.entity.domainId = newId();
    else if (fault === 'rubric') skill.entity.rubric.criteria[0]!.performanceLevels = ['fail', 'pass'];
    else if (fault === 'contexts') outline.policies[0]!.contexts.pop();
    else if (fault === 'extra_skill') {
      const extra = structuredClone(skill); extra.key = 'extra'; extra.entity.id = newId(); extra.hash = hash(extra.entity); outline.definitions.push(extra);
    } else if (fault === 'duplicate') outline.definitions.push(skill);
    else outline.units[0]!.goalIds = [newId()];
    skill.hash = hash(skill.entity);
    const before = new Map(f.io.files);
    await assert.rejects(f.service.draftOutline(f.areaId, outline)); assert.deepEqual(f.io.files, before);
  }
});

test('reuse is exact and never rewrites shared definitions or silently configures an unbound skill', async () => {
  const f = await studyFixture(), originals = new Map<string, string>();
  for (const d of f.outline.definitions) {
    const path = await f.notes.create(d.entity, 'Unrelated authored explanation\n'); originals.set(path, f.io.files.get(path)!); d.mode = 'reuse';
  }
  f.outline.policies = [];
  await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const approved = await f.service.selectedOutline(f.areaId);
  assert.equal(approved.definitionNotes.length, 0); assert.equal(approved.policies.length, 0);
  for (const [path, text] of originals) assert.equal(f.io.files.get(path), text);
  const skill = f.outline.definitions.find(d => d.entity.kind === 'competency')!.entity.id;
  await assert.rejects(f.service.selectedPolicy(f.areaId, skill), /unconfigured/);
  const lesson: LessonProposal['lesson'] = { outline: approvalRef(approved), objective: 'Test', rationale: '', unitIds: [f.outline.units[0]!.id],
    primaryGoalId: f.outline.units[0]!.goalIds[0]!, competencyIds: [skill], activities: [{ id: newId(), kind: 'understanding_check',
      title: 'Explain', instructions: 'Explain a choice', competencyIds: [skill], sourceIds: [] }] };
  await assert.rejects(f.service.draftLesson(f.areaId, lesson), /scope/);
  lesson.activities[0]!.kind = 'study'; await f.service.draftLesson(f.areaId, lesson);
});

test('every interruption point preserves exact writes and allows explicit local recovery without a provider', async () => {
  for (let failAt = 1; failAt <= 7; failAt++) {
    const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline);
    let writes = 0; f.io.failure = op => op === 'write' && ++writes === failAt;
    await assert.rejects(f.service.approve(ref), /Injected crash/);
    f.io.failure = undefined;
    const preserved = new Map(f.io.files);
    await assert.rejects(f.service.selectedOutline(f.areaId));
    if (failAt === 1) {
      assert.ok(![...f.io.files.keys()].some(path => path.endsWith('/Intent.json'))); continue;
    }
    const intent = await acceptedIntent(f), reopened = f.reopen();
    await reopened.recover(f.areaId, approvalRef(intent));
    assert.deepEqual(approvalRef(await reopened.selectedOutline(f.areaId)), approvalRef(intent));
    for (const [path, text] of preserved) if (!path.endsWith(`${f.areaId}.md`)) assert.equal(f.io.files.get(path), text);
    const completed = new Map(f.io.files); await reopened.recover(f.areaId, approvalRef(intent)); assert.deepEqual(f.io.files, completed);
    assert.equal(f.catalog.entities().filter(e => e.kind === 'session').length, 0);
  }
});

test('uncertain accepted-intent creation stops the invocation; only explicit later recovery can continue', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline), create = f.io.create.bind(f.io);
  f.io.create = async (path, text) => { await create(path, text); if (path.endsWith('/Intent.json')) throw new Error('uncertain completion'); };
  await assert.rejects(f.service.approve(ref), /uncertain/);
  assert.equal(f.catalog.entities().length, 1);
  f.io.create = create;
  const intent = await acceptedIntent(f); await f.reopen().recover(f.areaId, approvalRef(intent));
  assert.ok((await f.areas.read(f.areaId)).area.outline);
});

test('an authored edit during application retains the commit and requires exact local re-review before selection', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline), area = await f.areas.read(f.areaId);
  const create = f.io.create.bind(f.io); let changed = false;
  f.io.create = async (path, text) => {
    await create(path, text);
    if (!changed && path.endsWith('/Commit.json')) { changed = true; f.io.files.set(area.path, f.io.files.get(area.path)! + 'My concurrent note\n'); }
  };
  await assert.rejects(f.service.approve(ref), /stale/);
  const intent = await acceptedIntent(f), approvedRef = approvalRef(intent);
  assert.equal((await f.store.approval(f.areaId, approvedRef)).committed, true);
  assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
  await assert.rejects(f.reopen().recover(f.areaId, approvedRef), /stale/);
  const review = await f.areas.read(f.areaId);
  await f.reopen().recover(f.areaId, approvedRef, review.textHash);
  assert.ok(f.io.files.get(area.path)!.endsWith('My concurrent note\n'));
});

test('partial application never overwrites a conflicting or torn definition/policy/commit', async () => {
  for (const location of ['definition', 'policy', 'commit']) {
    const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline);
    f.io.failure = (_op, path) => path.includes('/Domains/');
    await assert.rejects(f.service.approve(ref)); f.io.failure = undefined;
    const intent = await acceptedIntent(f), a = approvalRef(intent);
    let path: string;
    if (location === 'definition') path = `Learning/Domains/${f.outline.primaryDomainId}.md`;
    else if (location === 'policy') path = f.store.policyPath(intent.policies[0]!.id);
    else path = `${f.store.approvalFolder(f.areaId, a)}/${a.id}/Commit.json`;
    f.io.files.set(path, 'Torn or foreign contents — preserve');
    await assert.rejects(f.reopen().recover(f.areaId, a));
    assert.equal(f.io.files.get(path), 'Torn or foreign contents — preserve');
    assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
    await assert.rejects(f.service.selectedPolicy(f.areaId, f.outline.policies[0]!.competencyId));
  }
});

test('a synchronized competing approval makes an already selected outline read-only without a timestamp winner', async () => {
  const f = await studyFixture(), selected = await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const intent = (await f.store.approval(f.areaId, selected)).intent;
  const competitor = structuredClone(intent); competitor.id = newId(); competitor.createdAt = '2026-11-16T12:01:00.000Z';
  for (const policy of competitor.policies) { policy.id = newId(); policy.approvalId = competitor.id; policy.createdAt = competitor.createdAt; }
  studyApprovalSchema.parse(competitor);
  f.io.files.set(`${f.store.approvalFolder(f.areaId, selected)}/${competitor.id}/Intent.json`, canonical(competitor));
  const before = new Map(f.io.files);
  await assert.rejects(f.reopen().selectedOutline(f.areaId), /conflict/);
  await assert.rejects(f.reopen().recover(f.areaId, selected), /conflict/);
  assert.deepEqual(f.io.files, before); assert.deepEqual((await f.areas.read(f.areaId)).area.outline, selected);
});

test('unknown approval files, forged commit references and a selected pending intent never activate', async () => {
  for (const fault of ['unknown', 'commit', 'pending']) {
    const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline);
    f.io.failure = (_op, path) => path.includes('/Domains/'); await assert.rejects(f.service.approve(ref)); f.io.failure = undefined;
    const intent = await acceptedIntent(f), a = approvalRef(intent), folder = `${f.store.approvalFolder(f.areaId, a)}/${a.id}`;
    if (fault === 'unknown') f.io.files.set(`${folder}/Copy.json`, '{}');
    else if (fault === 'commit') f.io.files.set(`${folder}/Commit.json`, canonical({ ...studyCommit(intent), writesHash: hash('wrong') }));
    else {
      const read = await f.areas.read(f.areaId);
      await f.notes.update({ ...read.area, primaryDomainId: f.outline.primaryDomainId, outline: a });
    }
    await assert.rejects(f.service.selectedOutline(f.areaId));
    await assert.rejects(f.service.selectedPolicy(f.areaId, f.outline.policies[0]!.competencyId));
    await assert.rejects(f.service.prepareRun(f.areaId));
  }
});

test('explicit invalidation during acceptance prevents writes and changed sources after approval withhold fresh use', async () => {
  const f = await studyFixture(true), ref = await f.service.draftOutline(f.areaId, f.outline), list = f.io.list.bind(f.io);
  f.io.list = async folder => { const result = await list(folder); if (folder?.includes('/StudyApprovals/')) f.service.invalidate(); return result; };
  await assert.rejects(f.service.approve(ref), /stale/);
  assert.ok(![...f.io.files.keys()].some(path => path.endsWith('/Intent.json')));
  f.io.list = list; await f.service.approve(ref);
  const before = new Map(f.io.files); f.io.files.set(f.source, 'Edited source');
  await assert.rejects(f.reopen().selectedOutline(f.areaId), /source_stale/);
  for (const [path, text] of before) if (path !== f.source) assert.equal(f.io.files.get(path), text);
});

test('lesson approval is separate from execution, validates scope and reserves one parent session for all activities', async () => {
  const f = await studyFixture(), { lessonRef, lesson } = await approvedLesson(f);
  assert.deepEqual((await f.areas.read(f.areaId)).area.lesson, lessonRef);
  assert.equal((await f.areas.read(f.areaId)).area.currentRun, undefined);
  const next = structuredClone(lesson); next.unitIds = [newId()]; await assert.rejects(f.service.draftLesson(f.areaId, next), /scope/);
  next.unitIds = lesson.unitIds; next.activities[0]!.sourceIds = [newId()]; await assert.rejects(f.service.draftLesson(f.areaId, next), /scope/);
  const readyRef = await f.service.prepareRun(f.areaId), ready = (await f.store.run(readyRef.id))!;
  assert.equal(ready.activities.length, 3); assert.equal(ready.status, 'ready');
  assert.equal(f.catalog.entities().filter(e => e.kind === 'session').length, 0);
  await assert.rejects(f.service.executableRun(f.areaId), /not_executable/);
  await assert.rejects(f.service.prepareRun(f.areaId), /run_conflict/);
  f.preferences.defaults.minimumSpacingHours = 48;
  await assert.rejects(f.service.selectedLesson(f.areaId), /settings_stale/);
});

test('newly revised outlines keep old approval bytes; changed skill meanings receive new identities', async () => {
  const f = await studyFixture(), first = await f.service.approve(await f.service.draftOutline(f.areaId, f.outline)), history = new Map(f.io.files);
  const next = generatedOutline(), revised = await f.service.draftOutline(f.areaId, next), ref = await f.service.approve(revised);
  assert.notDeepEqual(first, ref); assert.notEqual(next.policies[0]!.competencyId, f.outline.policies[0]!.competencyId);
  assert.equal((await f.store.approval(f.areaId, first)).committed, true);
  for (const [path, text] of history) if (!path.endsWith(`${f.areaId}.md`)) assert.equal(f.io.files.get(path), text);
  await assert.rejects(f.service.selectedPolicy(f.areaId, f.outline.policies[0]!.competencyId), /unconfigured/);
  assert.ok([...f.io.files.keys()].every(path => !path.includes('/Events/')));
});

test('renamed accepted definitions can recover by stable ID while retaining authored body additions', async () => {
  const f = await studyFixture(), ref = await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const id = f.outline.policies[0]!.competencyId, original = f.catalog.path(id)!, path = 'Learning/My skill.md';
  const text = f.io.files.get(original)! + '\nMy explanation of this skill.\n';
  f.io.files.delete(original); f.catalog.update(original); f.io.files.set(path, text); f.catalog.update(path, text);
  await f.reopen().recover(f.areaId, ref);
  assert.equal(f.catalog.path(id), path); assert.equal(f.io.files.get(path), text); assert.equal(f.io.files.has(original), false);
});

test('forged run state cannot replace a committed lesson or invent a matching active session', async () => {
  const f = await studyFixture(); await approvedLesson(f); const ref = await f.service.prepareRun(f.areaId), ready = (await f.store.run(ref.id))!;
  const active = { ...ready, revision: 1, previous: hash(ready), status: 'active' as const };
  await f.store.saveRun(active);
  const read = await f.areas.read(f.areaId); await f.notes.update({ ...read.area, currentRun: studyRef(active) });
  await assert.rejects(f.service.executableRun(f.areaId), /definition_unavailable/);
  const note = { schemaVersion: 1 as const, kind: 'session' as const, id: active.sessionId, domainId: f.outline.primaryDomainId,
    createdAt: ready.createdAt, updatedAt: ready.createdAt, startedAt: ready.createdAt, name: 'Incorrect session', mode: 'guided' as const,
    status: 'active' as const, targetCompetencyIds: [], sources: [] };
  f.io.files.set(`Learning/Sessions/${note.id}.md`, createNote(note, '')); f.catalog.update(`Learning/Sessions/${note.id}.md`, createNote(note, ''));
  await assert.rejects(f.service.executableRun(f.areaId), /run_session/);
});

test('missing or forked proposal history withholds a selected approval without modifying saved decisions', async () => {
  for (const missing of [true, false]) {
    const f = await studyFixture(), draft = await f.service.draftOutline(f.areaId, f.outline), p = (await f.store.proposal(draft.id))!;
    const ref = await f.service.approve(draft), folder = `Learning/Records/StudyPlanning/${draft.id}`;
    if (missing) f.io.files.delete(`${folder}/Start.json`);
    else for (const time of ['2026-11-16T12:00:01.000Z', '2026-11-16T12:00:02.000Z']) {
      const next = { ...p, revision: 1, previous: hash(p), createdAt: time, provenance: 'learner_edit' };
      f.io.files.set(`${folder}/State/${hash(next)}.json`, canonical(next));
    }
    const before = new Map(f.io.files);
    await assert.rejects(f.service.selectedOutline(f.areaId)); await assert.rejects(f.reopen().recover(f.areaId, ref));
    assert.deepEqual(f.io.files, before);
  }
});

test('source edits after accepted intent may retain a commit but cannot activate its stale plan', async () => {
  const f = await studyFixture(true), draft = await f.service.draftOutline(f.areaId, f.outline), create = f.io.create.bind(f.io);
  f.io.create = async (path, text) => { await create(path, text); if (path.endsWith('/Intent.json')) f.io.files.set(f.source, 'A newly edited source'); };
  await assert.rejects(f.service.approve(draft), /source_stale/);
  const intent = await acceptedIntent(f), ref = approvalRef(intent);
  assert.equal((await f.store.approval(f.areaId, ref)).committed, true);
  assert.equal((await f.areas.read(f.areaId)).area.outline, undefined);
  const before = new Map(f.io.files); await assert.rejects(f.reopen().recover(f.areaId, ref), /source_stale/);
  assert.deepEqual(f.io.files, before); assert.equal(f.io.files.get(f.source), 'A newly edited source');
});

test('changed assessment context meaning requires a new context identity while unchanged definitions remain reusable', async () => {
  const f = await studyFixture(); await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const next = structuredClone(f.outline); for (const d of next.definitions) d.mode = 'reuse';
  const oldKey = next.policies[0]!.contexts[0]!.key;
  next.policies[0]!.contexts[0]!.description = 'A different task in a tropical park';
  await assert.rejects(f.service.draftOutline(f.areaId, next), /context_identity_changed/);
  next.policies[0]!.contexts[0]!.key = newId();
  await f.service.approve(await f.service.draftOutline(f.areaId, next));
  const policy = await f.service.selectedPolicy(f.areaId, next.policies[0]!.competencyId);
  assert.ok(!policy.conditions.some(condition => condition.contextKey === oldKey));
  assert.equal(policy.competencyId, f.outline.policies[0]!.competencyId);
});

test('selected-source file and excerpt bounds reject oversize input without trimming or rewriting the note', async () => {
  for (const kind of ['file', 'excerpt']) {
    const f = await studyFixture(true), read = await f.areas.read(f.areaId);
    const text = kind === 'file' ? 'x'.repeat(256 * 1024 + 1) : '🌳'.repeat(1025);
    f.io.files.set(f.source, text);
    const excerpt = kind === 'file' ? text.slice(0, 100) : text;
    await f.areas.edit(read, { name: read.area.name, brief: read.area.brief, status: 'active', sources: [
      { ...read.area.sources[0]!, end: excerpt.length, noteHash: hash(text), excerptHash: hash(excerpt) }] });
    const before = new Map(f.io.files);
    await assert.rejects(f.service.draftOutline(f.areaId, f.outline)); assert.deepEqual(f.io.files, before);
  }
});
