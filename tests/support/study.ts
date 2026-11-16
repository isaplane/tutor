import { CatalogIndex, CatalogRepository } from '../../src/core/catalog';
import { hash, newId } from '../../src/core/canonical';
import { defaultLearningPreferences } from '../../src/core/learning-preferences';
import { StudyAreaRepository } from '../../src/core/study-areas';
import type { LessonProposal, OutlineProposal } from '../../src/core/study-records';
import { approvalRef } from '../../src/core/study-records';
import { StudyWorkflow } from '../../src/core/study-workflow';
import { StudyStore } from '../../src/storage/study';
import { MemoryIO } from './memory';

export const studyTime = '2026-11-16T12:00:00.000Z';
export function generatedOutline(): OutlineProposal['outline'] {
  const domainId = newId(), competencyId = newId(), goalId = newId();
  const base = { schemaVersion: 1 as const, createdAt: studyTime, updatedAt: studyTime };
  const definitions: OutlineProposal['outline']['definitions'] = [
    { key: 'subject', mode: 'create', hash: '', entity: { ...base, id: domainId, kind: 'domain',
      name: 'Urban trees', description: 'Tree selection for streets', pack: { id: 'generic', version: '1' },
      dimensions: [{ id: 'explanation', label: 'Explanation' }], assessmentTypes: ['explanation'], goalIds: [goalId] } },
    { key: 'site', mode: 'create', hash: '', entity: { ...base, id: competencyId, kind: 'competency', domainId,
      name: 'Explain site constraints', description: 'Connect site conditions with a suitable choice', definitionVersion: '1',
      conceptIds: [], prerequisiteIds: [], rubric: { id: 'site-reasoning', version: '1', criteria: [{ id: 'reason', dimensionId: 'explanation',
        description: 'Explain how soil, space and climate affect tree choice', performanceLevels: ['unsupported', 'supported'] }] } } },
    { key: 'outcome', mode: 'create', hash: '', entity: { ...base, id: goalId, kind: 'goal', domainId,
      name: 'Choose suitable street trees', description: '', targetCompetencyIds: [competencyId],
      performanceStandard: 'Justify a choice for a real street', priority: 50, status: 'active' } },
  ];
  for (const d of definitions) d.hash = hash(d.entity);
  return { primaryDomainId: domainId, definitions, units: [{ id: newId(), title: 'Reading a site', objective: 'Explain constraints', goalIds: [goalId] }],
    policies: [{ competencyId, template: 'generic.explanation.v1', contexts: [
      { key: newId(), description: 'A narrow dry street' }, { key: newId(), description: 'A wet open site' }] }], rationale: 'Start with site constraints.' };
}
export async function studyFixture(withSource = false) {
  const io = new MemoryIO(), catalog = new CatalogIndex(), notes = new CatalogRepository(io, catalog, 'Learning');
  const areas = new StudyAreaRepository(notes, () => studyTime), store = new StudyStore(io, 'Learning');
  const preferences = defaultLearningPreferences(), service = new StudyWorkflow(areas, store, () => preferences, () => studyTime);
  const source = 'User sources/Tree notes.md', sourceText = 'Street trees 🌳\r\nCheck soil, climate and root space.\r\n';
  if (withSource) io.files.set(source, sourceText);
  const areaId = await areas.create({ name: 'Trees for my neighborhood', brief: 'I want to understand practical choices for street trees.',
    sources: withSource ? [{ id: newId(), path: source, start: 0, end: sourceText.length, noteHash: hash(sourceText), excerptHash: hash(sourceText) }] : [],
    status: 'active' }, '# My study notes\n\nKeep this authored text.\n');
  const outline = generatedOutline();
  return { io, catalog, notes, areas, store, preferences, service, areaId, outline, source, sourceText,
    reopen: () => new StudyWorkflow(areas, new StudyStore(io, 'Learning'), () => preferences, () => studyTime) };
}
export async function approvedLesson(f: Awaited<ReturnType<typeof studyFixture>>) {
  const outlineRef = await f.service.approve(await f.service.draftOutline(f.areaId, f.outline));
  const outline = await f.service.selectedOutline(f.areaId);
  const lesson: LessonProposal['lesson'] = { outline: approvalRef(outline), unitIds: [f.outline.units[0]!.id],
    primaryGoalId: f.outline.units[0]!.goalIds[0]!, competencyIds: [f.outline.policies[0]!.competencyId], objective: 'Compare site constraints',
    rationale: 'Apply the first unit.', activities: ['study', 'applied_practice', 'understanding_check'].map((kind, i) => ({
      id: newId(), kind: kind as 'study' | 'applied_practice' | 'understanding_check', title: `Activity ${i + 1}`,
      instructions: 'Explain your reasoning.', competencyIds: [f.outline.policies[0]!.competencyId], sourceIds: [],
    })) };
  const draft = await f.service.draftLesson(f.areaId, lesson), lessonRef = await f.service.approve(draft);
  return { outlineRef, lessonRef, lesson, draft };
}
