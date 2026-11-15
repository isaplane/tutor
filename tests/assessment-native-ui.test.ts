import assert from 'node:assert/strict';
import { test } from 'node:test';
import FoundationPlugin from '../src/main';
import { SubscriptionControls } from '../src/providers/subscription-controls';
import { VAULT_MARKER, VAULT_MARKER_TEXT } from '../src/obsidian/disposable';
import { AssessmentModal } from '../src/obsidian/assessment-modal';
import { AppStub, EditorStub, ElementStub, MarkdownView, Modal, Notice, Plugin as PluginStub, TFile } from './support/obsidian';
import { nativeAssessmentFixture } from './support/native-assessment';
import { deferred } from './support/assessment-attempt';
import { responseEvents, responseSse, streamResponse } from './support/subscription-responses';
import { TEST_AUTH_NOW } from './support/subscription-auth';

const manifest = { id: 'adaptive-learning-foundation', name: 'tutor', version: '0.3.22', minAppVersion: '1.11.4', author: 'test', description: 'fixture', isDesktopOnly: true };
async function fixture(assessmentEnabled = true, connect = true) {
  const native = await nativeAssessmentFixture(), app = new AppStub();
  app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); app.io.files.set('Learning/Original.md', 'Preserve this generated note.\n');
  const plugin = new FoundationPlugin(app.asApp(), manifest); let opens = 0;
  const controls = new SubscriptionControls(async () => { opens++; return native.sessions; }, async () => {}, native.admission,
    assessmentEnabled ? native.admission : undefined);
  Object.defineProperty(native.admission, 'selection', { value: () => {
    const status = controls.status(), selected = status.registrations.find(row => row.id === status.selected);
    return { registration: status.selected, model: status.model, reviewed: status.includedUseReviewed,
      ready: plugin.settings?.provider === 'subscription' && status.connected && !status.busy && !status.error && !status.cleanupFailed && selected?.status === 'ready' && selected.accessReady };
  } });
  Object.defineProperty(plugin, 'nativeAdmission', { value: native.admission });
  Object.defineProperty(plugin, 'subscription', { value: controls });
  const authCalls = native.http.calls.length;
  await plugin.onload(); assert.equal(opens, 0); assert.equal(native.http.calls.length, authCalls); assert.equal(native.requests.length, 0);
  // Only the disk boundary is substituted with an atomic in-memory fixture.
  // Dedicated filesystem tests exercise these new paths with the real wx adapter.
  plugin.assessments.store.io.create = app.io.create.bind(app.io);
  const stub = plugin as unknown as PluginStub;
  const command = async (id: string) => { const command = stub.commands.find(command => command.id === id); assert.ok(command?.callback, id);
    command.callback(); await plugin.settled(); await new Promise(resolve => setImmediate(resolve)); };
  if (connect) {
    await plugin.updateProviderSettings({ provider: 'subscription' }); await plugin.subscriptionControl('load');
    await plugin.subscriptionControl('select', native.registration.id); await plugin.subscriptionControl('connect');
    await plugin.subscriptionControl('model', 'fixture-model'); await plugin.subscriptionControl('review_included');
  }
  await command('start-statistics');
  const file = app.workspace.active!, editor = new EditorStub(await app.io.read(file.path));
  editor.text = editor.text.replace('### You 1\n\n', '### You 1\nA larger sample reduces sampling variability.\n\n');
  const view = new MarkdownView(file, editor); app.workspace.view = view; app.workspace.leaves = [{ view }];
  const session = plugin.catalog.entities().find(entity => entity.kind === 'session' && plugin.catalog.path(entity.id) === file.path)!;
  const teaching = await plugin.lessons.store.load(session.id); assert.ok(teaching);
  const proposal = (init: RequestInit, supported = true) => {
    const input = JSON.parse(JSON.parse(String(init.body)).input[0].content);
    return JSON.stringify({ version: 'assessment.proposal.v1', snapshotId: input.snapshotId, snapshotHash: input.snapshotHash,
      targetHash: input.targetHash, assistance: input.assistance, confidence: 'moderate',
      results: input.competency.rubric.criteria.map((criterion: { id: string; dimensionId: string }) => ({ criterionId: criterion.id,
        dimensionId: criterion.dimensionId, level: supported ? 'supported' : 'unsupported',
        evidence: { start: 0, end: input.answer.length, excerpt: input.answer }, rationale: 'Generated native UI fixture.' })) });
  };
  native.response(init => streamResponse(responseSse(responseEvents(proposal(init))), 127));
  const modal = () => Modal.shown.at(-1)! as unknown as AssessmentModal;
  const root = () => modal().contentEl as unknown as ElementStub;
  const body = () => root().children.find(child => child.tag === 'div')!;
  const row = (name: string) => body().settings.find(row => row.name === name)!;
  const button = (name: string, label: string) => row(name).buttons.find(button => button.text === label)!;
  const choose = () => {
    row('Competency').dropdowns[0]!.change('targetCompetencyIds' in session ? session.targetCompetencyIds[0]! : '');
    row('Context').dropdowns[0]!.change('statistics.sample_size'); row('Assistance').dropdowns[0]!.change('independent');
  };
  const settle = async () => { await plugin.settled(); await new Promise(resolve => setImmediate(resolve)); };
  return { native, app, plugin, stub, command, file, editor, view, session, teaching, proposal, modal, root, body, row, button, choose, settle,
    close: async () => { stub.unload(); await plugin.settled(); await native.remove(); } };
}

test('fresh-vault assessment explains the Mock lesson prerequisite and preserves the answer after ChatGPT setup', async () => {
  const f = await fixture(true, false);
  try {
    assert.equal(f.plugin.settings.provider, 'mock'); assert.equal(f.teaching.state.schemaVersion, 1);
    assert.ok(f.editor.text.includes('Two random samples of the same size'));
    const originalAnswer = f.editor.text, files = [...f.app.io.files], modalCount = Modal.shown.length, authCalls = f.native.http.calls.length;
    await f.command('assess-answer');
    assert.match(Notice.messages.at(-1)!, /requires a lesson started with ChatGPT/);
    assert.equal(Modal.shown.length, modalCount); assert.equal(f.native.requests.length, 0);
    assert.equal(f.native.http.calls.length, authCalls); assert.deepEqual([...f.app.io.files], files);
    await f.plugin.updateProviderSettings({ provider: 'subscription' }); await f.plugin.subscriptionControl('load');
    await f.plugin.subscriptionControl('select', f.native.registration.id); await f.plugin.subscriptionControl('connect');
    await f.plugin.subscriptionControl('model', 'fixture-model'); await f.plugin.subscriptionControl('review_included');
    await f.command('assess-answer');
    assert.match(Notice.messages.at(-1)!, /requires a lesson started with ChatGPT/);
    assert.equal(f.editor.text, originalAnswer); assert.deepEqual(await f.plugin.lessons.store.load(f.session.id), f.teaching);
    assert.equal((await f.plugin.assessmentWorkflow.store.list(f.session.id)).length, 0);
    await f.command('start-statistics');
    const file = f.app.workspace.active!, editor = new EditorStub(await f.app.io.read(file.path));
    const view = new MarkdownView(file, editor); f.app.workspace.view = view; f.app.workspace.leaves = [{ view }];
    await f.command('assess-answer'); assert.match(Notice.messages.at(-1)!, /Write an answer in the lesson first/);
    assert.equal(Modal.shown.length, modalCount);
    editor.text = editor.text.replace('### You 1\n\n', '### You 1\nGenerated fresh answer.\n\n');
    await f.command('assess-answer'); assert.equal(Modal.shown.length, modalCount + 1);
    assert.ok(f.row('Assistance')); assert.equal(f.native.requests.length, 0);
    assert.equal(f.editor.text, originalAnswer); assert.deepEqual(await f.plugin.lessons.store.load(f.session.id), f.teaching);
    f.modal().close();
  } finally { await f.close(); }
});

test('native commands compose exact unsaved capture, guarded assessment HTTP, results and offline recovery without altering teaching', async () => {
  const f = await fixture();
  try {
    const lessonFiles = [...f.app.io.files].filter(([path]) => path.includes('/Lessons/') || path.endsWith('.md'));
    await f.command('assess-answer'); assert.equal(f.native.requests.length, 0); f.choose();
    f.button('Assess answer', 'Assess').click(); await f.settle();
    assert.equal(f.native.requests.length, 1);
    const action = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
    const saved = await f.plugin.assessmentWorkflow.inspect(action);
    assert.equal(saved.view?.evidenceCommitted, true);
    assert.equal(saved.view?.attempt.state.request.body, f.native.requests[0]?.body);
    assert.equal(saved.view?.attempt.state.snapshot.responseText, 'A larger sample reduces sampling variability.\n\n');
    for (const [path, text] of lessonFiles) assert.equal(f.app.io.files.get(path), text);
    assert.deepEqual(await f.plugin.lessons.store.load(f.session.id), f.teaching);
    f.modal().close(); await f.settle(); await f.plugin.subscriptionControl('disconnect');
    await f.command('assessment-results');
    f.button('Saved evidence', 'Recover saved evidence').click(); await f.settle(); assert.equal(f.native.requests.length, 1);
    assert.ok(f.body().children.some(child => child.text.includes('1 of 3 independent successes')));
    assert.equal(await f.app.io.read('Learning/Original.md'), 'Preserve this generated note.\n');
  } finally { await f.close(); }
});

test('record folder creation cannot make two committed guided assessments look incomplete', async () => {
  const f = await fixture();
  try {
    await f.command('assess-answer');
    for (let index = 0; index < 2; index++) {
      if (index) { f.button('Current answer', 'Review current answer').click(); await f.settle(); }
      f.choose(); f.row('Assistance').dropdowns[0]!.change('guided');
      f.button('Assess answer', 'Assess').click(); await f.settle();
    }
    assert.ok(f.body().children.some(child => child.text.includes('Coverage: 2 of 2') && child.text.includes('Complete within')));
    const before = new Map(f.app.io.files), requests = f.native.requests.length, authCalls = f.native.http.calls.length;
    const folder = `Learning/Records/Events/${f.plugin.settings.writerId}`;
    const stat = f.app.vault.adapter.stat.bind(f.app.vault.adapter);
    f.app.vault.adapter.stat = async path => path === folder ? { type: 'folder', size: 0, mtime: 0 } : stat(path);
    // Obsidian's create event accepts TFolder as well as TFile. The adapter's
    // file-only stat correctly returns undefined for this existing directory.
    f.app.vault.emit('create', { path: folder, children: [] }); await f.settle();
    f.button('Saved evidence', 'Refresh result').click(); await f.settle();
    assert.deepEqual(f.plugin.ledger.diagnostics(), []);
    assert.ok(f.body().children.some(child => child.text.includes('Coverage: 2 of 2') && child.text.includes('Complete within')));
    assert.ok(f.body().children.some(child => child.text.includes('0 of 3 independent successes')));
    assert.equal(f.native.requests.length, requests); assert.equal(f.native.http.calls.length, authCalls);
    assert.deepEqual(f.app.io.files, before);
  } finally { await f.close(); }
});

test('real malformed and deleted record files still withhold native coverage and expose the reason', async () => {
  const f = await fixture();
  try {
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const action = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
    const before = new Map(f.app.io.files), requests = f.native.requests.length, authCalls = f.native.http.calls.length;
    const malformed = 'Learning/Records/Commits/generated-malformed.json';
    f.app.io.files.set(malformed, '{"incomplete":');
    f.app.vault.emit('create', new TFile(malformed)); await f.settle();
    f.button('Saved evidence', 'Refresh result').click(); await f.settle();
    assert.ok(f.body().children.some(child => child.text.includes('Coverage: 1 of 1') && child.text.includes('Incomplete')));
    assert.ok(f.body().children.some(child => child.text.includes('Withheld assessments: 0. Storage diagnostics: invalid_record')));
    assert.ok(f.body().children.some(child => child.text.includes('Inspect storage conflicts and unresolved records')));
    assert.equal(f.app.io.files.get(malformed), '{"incomplete":');
    for (const [path, text] of before) assert.equal(f.app.io.files.get(path), text);
    const segment = [...f.app.io.files.keys()].find(path => path.includes('/Events/') && path.endsWith('.jsonl'))!;
    f.app.io.files.delete(segment); f.app.vault.emit('delete', new TFile(segment)); await f.settle();
    const window = await f.plugin.ledger.assessmentWindow(action.competencyId, f.plugin.catalog);
    assert.equal(window.coverage.complete, false); assert.ok(window.coverage.diagnosticCodes.includes('missing_record_file'));
    assert.equal(await f.plugin.ledger.getEvent(action.id), undefined);
    assert.equal(f.native.requests.length, requests); assert.equal(f.native.http.calls.length, authCalls);
  } finally { await f.close(); }
});

test('editing an assessed native answer excludes its snapshot; a fresh assessment and correction stay separate from normal teaching', async () => {
  const f = await fixture();
  try {
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const first = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!; f.modal().close(); await f.settle();
    f.editor.text = f.editor.text.replace('reduces sampling variability.', 'reduces sampling variability because independent observations average out.');
    f.app.workspace.emit('editor-change', f.editor, f.view); await f.settle();
    assert.equal((await f.plugin.assessmentWorkflow.inspect(first)).excluded, true);
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const second = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
    await f.plugin.assessmentWorkflow.correct(first, second, 'Added the missing explanation');
    assert.equal((await f.plugin.assessmentWorkflow.progress(second)).independentSuccesses, 1);
    const rules = structuredClone(f.plugin.settings.learning); rules.defaults.minimumSuccesses = 5; await f.plugin.updateLearningSettings(rules);
    assert.ok(!f.body().children.some(child => child.text.includes('of 3 independent successes')));
    f.button('Saved evidence', 'Refresh result').click(); await f.settle(); assert.ok(f.body().children.some(child => child.text.includes('of 5 independent successes')));
    assert.equal(f.native.requests.length, 2); f.modal().close(); await f.settle();
    f.native.response(() => streamResponse()); await f.command('submit-answer');
    assert.equal(f.native.requests.length, 3); assert.equal((await f.plugin.assessmentWorkflow.store.list(f.session.id)).length, 2);
    assert.equal((await f.plugin.lessons.store.load(f.session.id))?.state.attempt?.status, 'inserted');
    assert.ok(f.editor.text.includes('### Tutor reply 1')); assert.ok(f.editor.text.includes('### You 2'));
  } finally { await f.close(); }
});

test('expired model catalog explains refusal and explicit settings refresh resumes only the edited assessment', async () => {
  const f = await fixture();
  try {
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const first = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
    assert.equal((await f.plugin.assessments.inspect(first.id))?.evidenceCommitted, true);
    const firstState = (await f.plugin.assessments.inspect(first.id))!.attempt.state;
    f.modal().close(); await f.settle();
    f.editor.text = f.editor.text.replace('reduces sampling variability.', 'reduces sampling variability across repeated samples.');
    f.app.workspace.emit('editor-change', f.editor, f.view); await f.settle();
    f.native.setNow(TEST_AUTH_NOW + 5 * 60_000 + 1);
    assert.equal(f.plugin.subscription.status().connected, true); assert.equal(f.plugin.subscription.status().model, 'fixture-model');
    assert.equal(f.plugin.subscription.status().modelReadiness, 'refresh_required');
    const authCalls = f.native.http.calls.length;
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    const status = f.root().children.find(child => child.attributes.role === 'status')!;
    assert.match(status.text, /model list.*expired/i);
    assert.equal(f.native.requests.length, 1); assert.equal(f.native.http.calls.length, authCalls);
    assert.equal((await f.plugin.assessmentWorkflow.store.list(f.session.id)).length, 1);
    f.modal().close(); await f.settle();
    const answer = f.editor.text, files = [...f.app.io.files];
    const tab = f.stub.settingsTabs[0] as { display(): void; hide(): void; containerEl: ElementStub };
    const setting = (name: string) => tab.containerEl.children.find(el => el.tag === 'div')!.settings.find(row => row.name === name)!;
    tab.display();
    assert.match(setting('ChatGPT').description, /Connected.*model list expired/);
    assert.match(setting('ChatGPT model').description, /Refresh models/);
    assert.equal(f.native.http.calls.length, authCalls);
    setting('ChatGPT model').buttons.find(button => button.text === 'Refresh models')!.click();
    await f.settle();
    assert.deepEqual(f.native.http.calls.slice(authCalls), [{ route: 'models', method: 'GET' }]);
    assert.equal(f.plugin.subscription.status().modelReadiness, 'ready');
    assert.equal(f.plugin.subscription.status().model, 'fixture-model');
    assert.equal(f.plugin.subscription.status().includedUseReviewed, false);
    assert.equal(setting('ChatGPT model').dropdowns[0]!.value, 'fixture-model');
    assert.doesNotMatch(setting('ChatGPT').description, /expired/);
    assert.equal(f.native.requests.length, 1); assert.deepEqual([...f.app.io.files], files); assert.equal(f.editor.text, answer);
    setting('Included usage').buttons[0]!.click(); await f.settle(); tab.hide();
    assert.equal(f.native.requests.length, 1);
    await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await f.settle();
    assert.equal(f.native.requests.length, 2);
    const second = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
    assert.notEqual(second.id, first.id);
    const saved = await f.plugin.assessments.inspect(second.id);
    assert.equal(saved?.evidenceCommitted, true);
    assert.match(saved!.attempt.state.snapshot.responseText, /across repeated samples/);
    assert.deepEqual((await f.plugin.assessments.inspect(first.id))!.attempt.state, firstState);
    assert.equal(f.editor.text, answer);
    f.modal().close(); await f.settle();
    await f.plugin.subscriptionControl('disconnect'); await f.command('assessment-results');
    f.button('Saved evidence', 'Recover saved evidence').click(); await f.settle();
    assert.equal(f.native.requests.length, 2); assert.equal(f.native.http.calls.length, authCalls + 1);
    f.modal().close();
  } finally { await f.close(); }
});

test('native cancellation, model selection and unload await owned assessment HTTP cleanup and retain no-resend drafts', async () => {
  for (const action of ['cancel', 'disconnect', 'model', 'unload'] as const) {
    const f = await fixture(), started = deferred(), cleanupEntered = deferred(), cleanupRelease = deferred(); let cleaned = false;
    try {
      f.native.response(init => new Response(new ReadableStream({ start(controller) {
        controller.enqueue(new TextEncoder().encode(responseSse(responseEvents(f.proposal(init)).slice(0, 5)))); started.resolve();
      }, async cancel() { cleanupEntered.resolve(); await cleanupRelease.promise; cleaned = true; } })));
      await f.command('assess-answer'); f.choose(); f.button('Assess answer', 'Assess').click(); await started.promise;
      let done = false;
      const stopping = (async () => {
        if (action === 'cancel') await f.command('cancel-assessment');
        else if (action === 'unload') { f.stub.unload(); await f.plugin.settled(); }
        else await f.plugin.subscriptionControl(action, action === 'model' ? 'fixture-model' : '');
        done = true;
      })();
      await cleanupEntered.promise; assert.equal(done, false); assert.equal(cleaned, false);
      cleanupRelease.resolve(); await stopping; await f.settle();
      assert.equal(cleaned, true); assert.equal(f.native.requests.length, 1);
      const receipt = (await f.plugin.assessmentWorkflow.store.list(f.session.id))[0]!;
      const saved = await f.plugin.assessments.inspect(receipt.id);
      assert.equal(saved?.attempt.state.status, 'cancelled'); assert.equal(saved?.evidenceCommitted, false);
      if (action !== 'unload') { await f.plugin.assessments.recover(receipt.id); assert.equal(f.native.requests.length, 1); }
      // A fresh listing must be able to acquire the same exclusive store lease.
      assert.ok((await f.native.protectedStore.listIds()).includes(f.native.registration.id));
    } finally { cleanupRelease.resolve(); await f.close(); }
  }
});

test('teaching-enabled controls do not implicitly enable assessment, and a changed exact marker refuses dispatch', async () => {
  const blocked = await fixture(false);
  try {
    await blocked.command('assess-answer'); blocked.choose(); blocked.button('Assess answer', 'Assess').click(); await blocked.settle();
    assert.equal(blocked.native.requests.length, 0); assert.equal((await blocked.plugin.assessmentWorkflow.store.list(blocked.session.id)).length, 0);
  } finally { await blocked.close(); }
  const f = await fixture();
  try {
    await f.command('assess-answer'); f.choose(); f.app.io.files.set(VAULT_MARKER, 'changed');
    f.button('Assess answer', 'Assess').click(); await f.settle(); assert.equal(f.native.requests.length, 0);
    assert.equal((await f.plugin.assessmentWorkflow.store.list(f.session.id)).length, 0);
    assert.ok(!Notice.messages.some(message => message.includes('generated-access-token')));
  } finally { f.app.io.files.set(VAULT_MARKER, VAULT_MARKER_TEXT); await f.close(); }
});

test('native cancel while a queued assessment waits for the marker prevents any later capture claim or HTTP', async () => {
  const f = await fixture(), entered = deferred(), release = deferred();
  try {
    await f.command('assess-answer'); f.choose();
    const read = f.plugin.ledger.io.read.bind(f.plugin.ledger.io); let held = false;
    f.plugin.ledger.io.read = async path => {
      if (path === VAULT_MARKER && !held) { held = true; entered.resolve(); await release.promise; }
      return read(path);
    };
    f.button('Assess answer', 'Assess').click(); await entered.promise;
    f.stub.commands.find(command => command.id === 'cancel-assessment')!.callback!();
    await new Promise(resolve => setImmediate(resolve)); release.resolve(); await f.settle();
    assert.equal(f.native.requests.length, 0); assert.equal((await f.plugin.assessmentWorkflow.store.list(f.session.id)).length, 0);
  } finally { release.resolve(); await f.close(); }
});
