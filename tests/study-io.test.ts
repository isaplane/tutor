import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { FileSystemAdapter } from 'obsidian';
import { hash, newId } from '../src/core/canonical';
import { CatalogIndex, CatalogRepository } from '../src/core/catalog';
import { defaultLearningPreferences } from '../src/core/learning-preferences';
import { StudyAreaRepository } from '../src/core/study-areas';
import { STUDY_LIMITS } from '../src/core/study-records';
import { StudyWorkflow } from '../src/core/study-workflow';
import { ObsidianStudyIO } from '../src/obsidian/study-io';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { StudyStore } from '../src/storage/study';
import { NodeIO } from './support/node-io';
import { generatedOutline, studyTime } from './support/study';

async function disk(marked = true) {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'tutor-study-records-')));
  if (marked) await writeFile(join(base, VAULT_MARKER), VAULT_MARKER_TEXT);
  const adapter = new FileSystemAdapter(); adapter.getBasePath = () => base;
  return { base, io: new ObsidianStudyIO(adapter, 'Learning'), notes: new NodeIO(base, 'Learning'),
    remove: () => rm(base, { recursive: true, force: true }) };
}

test('dedicated study adapter exclusively creates each allowed record/definition path and denies unrelated writes', async () => {
  const f = await disk(), id = newId(), digest = hash('fixture');
  try {
    const paths = [
      `Records/StudyAttempts/${id}/Start.json`, `Records/StudyAttempts/${id}/Intent/${digest}.json`, `Records/StudyAttempts/${id}/State/${digest}.json`,
      `Records/StudyPlanning/${id}/Start.json`, `Records/StudyPlanning/${id}/State/${digest}.json`,
      `Records/StudyApprovals/${id}/${digest}/${id}/Intent.json`, `Records/StudyApprovals/${id}/${digest}/${id}/Commit.json`,
      `Records/StudyLessons/${id}/Start.json`, `Records/StudyLessons/${id}/State/${digest}.json`,
      `Records/StudyPolicies/${id}/Binding.json`, ...['Domains', 'Goals', 'Competencies'].map(kind => `${kind}/${id}.md`),
    ];
    for (const suffix of paths) {
      const path = `Learning/${suffix}`;
      await f.io.create(path, 'original'); await assert.rejects(f.io.create(path, 'overwrite'));
      assert.equal(await f.io.read(path), 'original');
    }
    for (const path of ['../outside', '/outside', 'Learning/Original.md', `Learning/Study Areas/${id}.md`,
      `Learning/Sessions/${id}.md`, `Learning/Records/Assessments/${id}/Start.json`,
      `Learning/Records/StudyPlanning/${id}/../Start.json`, `Learning/Records/StudyPolicies/${id}/Other.json`,
      `Learning/Records/StudyPlanning/${id}/State/not-a-hash.json`, `Learning\\Domains\\${id}.md`])
      await assert.rejects(f.io.create(path, '{}'), /path_refused/);
    await assert.rejects(f.io.create(`Learning/Records/StudyPlanning/${newId()}/Start.json`, 'x'.repeat(STUDY_LIMITS.recordBytes + 1)), /bounds/);
    assert.equal(await readFile(join(f.base, VAULT_MARKER), 'utf8'), VAULT_MARKER_TEXT);
  } finally { await f.remove(); }
});

test('concurrent study writers cannot overwrite an exclusive initial claim or a preexisting torn file', async () => {
  const f = await disk(), path = `Learning/Records/StudyPlanning/${newId()}/Start.json`;
  try {
    const outcomes = await Promise.allSettled([f.io.create(path, 'first'), f.io.create(path, 'second')]);
    assert.equal(outcomes.filter(value => value.status === 'fulfilled').length, 1);
    assert.equal(outcomes.filter(value => value.status === 'rejected').length, 1);
    assert.ok(['first', 'second'].includes(await f.io.read(path)));
    const torn = `Learning/Records/StudyLessons/${newId()}/Start.json`;
    await f.notes.create(torn, '{torn'); await assert.rejects(f.io.create(torn, '{}'));
    assert.equal(await f.io.read(torn), '{torn');
  } finally { await f.remove(); }
});

test('study IO rejects missing/exchanged markers and symlinks in parents or records on reads and writes', async () => {
  for (const where of ['unmarked', 'wrong_marker', 'marker_link', 'parent_link', 'target_link']) {
    const f = await disk(where !== 'unmarked'), outside = await realpath(await mkdtemp(join(tmpdir(), 'tutor-study-outside-')));
    const path = `Learning/Records/StudyPlanning/${newId()}/Start.json`, sentinel = join(outside, 'original');
    try {
      await writeFile(sentinel, 'preserve');
      if (where === 'wrong_marker') await writeFile(join(f.base, VAULT_MARKER), 'Not the disposable marker');
      if (where === 'marker_link') {
        await rm(join(f.base, VAULT_MARKER)); await writeFile(join(outside, 'marker'), VAULT_MARKER_TEXT);
        await symlink(join(outside, 'marker'), join(f.base, VAULT_MARKER));
      }
      if (where === 'parent_link') await symlink(outside, join(f.base, 'Learning'), 'dir');
      if (where === 'target_link') {
        await mkdir(join(f.base, path.slice(0, path.lastIndexOf('/'))), { recursive: true });
        await symlink(sentinel, join(f.base, path));
      }
      await assert.rejects(f.io.create(path, 'overwrite')); await assert.rejects(f.io.read(path));
      assert.equal(await readFile(sentinel, 'utf8'), 'preserve');
    } finally { await f.remove(); await rm(outside, { recursive: true, force: true }); }
  }
});

test('study IO bounds reads and sibling listings and refuses whole-course scans or unknown arrivals', async () => {
  const f = await disk(), folder = `Learning/Records/StudyPlanning/${newId()}`;
  try {
    assert.deepEqual(await f.io.list(folder), []);
    await f.io.create(`${folder}/Start.json`, '{}');
    for (let i = 0; i < 3; i++) await f.io.create(`${folder}/State/${hash(i)}.json`, '{}');
    assert.equal((await f.io.list(folder, 4)).length, 4);
    await assert.rejects(f.io.list(folder, 3), /bounds/);
    await assert.rejects(f.io.list('Learning/Records/StudyPlanning'), /path_refused/);
    await writeFile(join(f.base, `${folder}/Start.json`), 'x'.repeat(STUDY_LIMITS.recordBytes + 1));
    await assert.rejects(f.io.read(`${folder}/Start.json`), /bounds/);
    await writeFile(join(f.base, `${folder}/Start.json`), Buffer.from([0xff, 0xff]));
    await assert.rejects(f.io.read(`${folder}/Start.json`), /encoding/);
    await writeFile(join(f.base, `${folder}/Sync conflict.json`), '{}');
    await assert.rejects(f.io.list(folder), /path_refused/);
  } finally { await f.remove(); }
});

test('new marked-disk workflow applies and reopens an approved generic outline with exact immutable records', async () => {
  const f = await disk();
  try {
    const catalog = new CatalogIndex(), notes = new CatalogRepository(f.notes, catalog, 'Learning');
    const areas = new StudyAreaRepository(notes, () => studyTime), store = new StudyStore(f.io, 'Learning');
    const service = new StudyWorkflow(areas, store, defaultLearningPreferences, () => studyTime);
    const areaId = await areas.create({ name: 'Practical botany', brief: 'Learn how to choose street trees', status: 'active', sources: [] }, 'My notes\n');
    const outline = generatedOutline(), ref = await service.approve(await service.draftOutline(areaId, outline));
    const diskRecords = await f.notes.list('Learning'), original = new Map(await Promise.all(diskRecords.map(async path => [path, await f.notes.read(path)] as const)));
    const reopened = new StudyWorkflow(areas, new StudyStore(f.io, 'Learning'), defaultLearningPreferences, () => studyTime);
    await reopened.recover(areaId, ref);
    assert.equal((await reopened.selectedOutline(areaId)).id, ref.id);
    for (const [path, text] of original) assert.equal(await f.notes.read(path), text);
    assert.equal((await reopened.selectedPolicy(areaId, outline.policies[0]!.competencyId)).minimumConditions, 2);
  } finally { await f.remove(); }
});
