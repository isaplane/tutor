import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical, newId } from '../src/core/canonical';
import { StudyHistoryIndex } from '../src/storage/study-history';
import { studyFixture } from './support/study';

test('study history pages retain more than one page of drafts and update metadata incrementally', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline), root = (await f.store.proposal(ref.id))!;
  const index = new StudyHistoryIndex('Learning'), paths: string[] = [];
  for (let i = 0; i < 65; i++) {
    const proposal = { ...root, id: newId(), createdAt: new Date(Date.parse(root.createdAt) + i * 1000).toISOString() };
    const path = `Learning/Records/StudyPlanning/${proposal.id}/Start.json`; paths.push(path); index.update(path, canonical(proposal));
  }
  assert.equal(index.page(f.areaId).items.length, 32); assert.equal(index.page(f.areaId).remaining, 33);
  assert.equal(index.page(f.areaId, 64).items.length, 1); assert.equal(index.page(newId()).total, 0);
  index.update(paths.at(-1)!); assert.equal(index.page(f.areaId).total, 64);
  const page = index.page(f.areaId); page.items[0]!.id = 'changed'; assert.notEqual(index.page(f.areaId).items[0]!.id, 'changed');
});
test('study metadata reports corrupt or misnamed starts without assigning them authority', async () => {
  const f = await studyFixture(), ref = await f.service.draftOutline(f.areaId, f.outline), raw = canonical((await f.store.proposal(ref.id))!);
  const index = new StudyHistoryIndex('Learning'), path = `Learning/Records/StudyPlanning/${ref.id}/Start.json`;
  index.update(path, '{torn'); index.update(`Learning/Records/StudyPlanning/${newId()}/Start.json`, raw);
  assert.equal(index.page(f.areaId).total, 0); assert.equal(index.page(f.areaId).invalidFiles, 2);
  index.update(path, raw); assert.equal(index.page(f.areaId).total, 1); assert.equal(index.page(f.areaId).invalidFiles, 1);
  assert.throws(() => index.page(f.areaId, -1), /bounds/);
});
