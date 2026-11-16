import { hostname } from 'node:os';
import { resolve } from 'node:path';
import { FileSystemAdapter, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import type { App, TAbstractFile } from 'obsidian';
import { z } from 'zod';
import { CatalogIndex, CatalogRepository } from './core/catalog';
import { bytes, canonical, hash, newId, textHash } from './core/canonical';
import { idSchema, LIMITS } from './core/schemas';
import { examples, exampleSession, seedId } from './domain-packs/examples';
import { ObsidianNoteIO, ObsidianRecordIO } from './obsidian/adapters';
import { requireDisposable } from './obsidian/disposable';
import { EvidenceLedger } from './storage/ledger';
import { safeFixturePath, safeRoot } from './storage/io';
import { entityFromNote, updateOwned } from './core/catalog';
import { LessonService } from './core/lessons';
import { LessonStore } from './storage/lessons';
import { MockProvider } from './providers/mock';
import { CodexProvider, productionCodexFactory } from './providers/codex';
import { liveBlocker, connectionBlocker, PROVIDER_GATES } from './providers/readiness';
import { preflightCodex } from './providers/codex-process';
import { OwnedOperation } from './providers/owned-operation';
import { buildTutorContext, contextSelectionSchema } from './core/tutor-context';
import { readLesson } from './core/lesson-note';
import { snapshotHash, snapshotSchema } from './core/schemas';
import { MarkdownView } from 'obsidian';
import { SubscriptionControls } from './providers/subscription-controls';
import type { SubscriptionControlAction } from './providers/subscription-controls';
import { SubscriptionSessions, subscriptionFailureCode } from './providers/subscription-session';
import { SubscriptionHttpClient, assertAuthActive } from './providers/subscription-http';
import { openWindowsSubscriptionBrowser, openWindowsSubscriptionStore } from './providers/subscription-windows';
import { subscriptionNativeFetch } from './providers/subscription-native-http';
import { SubscriptionResponseClient } from './providers/subscription-responses';
import { buildSubscriptionContext } from './core/subscription-context';
import { NativeUnloadJournal } from './obsidian/subscription-unload';
import { SubscriptionLiveCheck, liveCheckContextSchema, nativeLiveReportSchema } from './providers/subscription-live-check';
import { NativeSubscriptionAdmission } from './providers/subscription-native-admission';
import type { SubscriptionLessonProvider } from './core/subscription-lesson';
import { auditLiveLesson, verifyLiveCheckpoint, verifySubscriptionCheckpoint } from './core/subscription-live-audit';
import { defaultLearningPreferences, learningPreferencesSchema, parseLearningPreferences } from './core/learning-preferences';
import { LearningSettingsEditor } from './obsidian/learning-settings';
import { AssessmentService } from './core/assessments';
import { AssessmentWorkflow } from './core/assessment-workflow';
import { MasteryService } from './core/mastery-service';
import { verifyAssessmentCheckpoint } from './core/assessment-checkpoint';
import { assessmentInputHash, captureAssessmentSource, nativeAssessmentChoices, prepareNativeAssessment } from './core/native-assessment';
import type { AssessmentDraft } from './core/native-assessment';
import { AssessmentStore } from './storage/assessments';
import { NativeAssessmentStore } from './storage/native-assessments';
import { ObsidianAssessmentIO } from './obsidian/assessment-io';
import { AssessmentModal, assessmentErrorMessage } from './obsidian/assessment-modal';
import { GoalEditor } from './core/goals';
import { NativeGoalPlanner, planningLessonPack } from './core/native-planner';
import type { ActivityChoice } from './core/native-planner';
import type { CandidatePlan } from './core/planner';
import { GoalModal } from './obsidian/goal-modal';
import { PlannerModal } from './obsidian/planner-modal';
import { runtimeAtLeast } from './core/runtime-version';
import { NativeStudyAreas } from './core/native-study';
import { planningProgress } from './core/planning-context';
import { ObsidianStudyIO } from './obsidian/study-io';
import { ObsidianStudySourceIO } from './obsidian/study-source-io';
import { StudyAreasModal } from './obsidian/study-modal';

const settingsSchema = z.strictObject({ schemaVersion: z.literal(1), learningRoot: z.string(), writerId: idSchema,
  provider: z.enum(['mock', 'codex', 'subscription']).default('mock'), modelId: z.string().max(101).default(''),
  codexEntry: z.string().max(4096).default(''),
  contextSelection: contextSelectionSchema.default({ definitionIds: [], excerpts: [] }),
  learning: learningPreferencesSchema.default(defaultLearningPreferences),
});
type Settings = z.infer<typeof settingsSchema>;

class TextModal extends Modal {
  constructor(app: App, private title: string, private text: string, private closed: () => void, private copy = false) { super(app); }
  onOpen(): void {
    this.contentEl.createEl('h2', { text: this.title });
    this.contentEl.createEl('pre', { text: this.text, attr: { class: 'tutor-report-text', tabindex: '0', 'aria-label': 'Report text' } });
    if (this.copy) new Setting(this.contentEl).addButton(button => button.setButtonText('Copy report').onClick(async () => {
      try { await navigator.clipboard.writeText(this.text); new Notice('Report copied.'); }
      catch { new Notice('Copy unavailable; select the report text.'); }
    }));
  }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}
class FixtureModal extends Modal {
  constructor(app: App, private path: string, private submit: (path: string) => void, private closed: () => void) { super(app); }
  onOpen(): void {
    this.contentEl.createEl('h2', { text: 'Import an evidence fixture' });
    new Setting(this.contentEl).setName('Fixture path').setDesc('Visible JSON file in this disposable vault.')
      .addText(input => input.setValue(this.path).onChange(value => { this.path = value; }))
      .addButton(button => button.setButtonText('Import').onClick(() => { this.submit(this.path); this.close(); }));
  }
  onClose(): void { this.contentEl.empty(); this.closed(); }
}

export default class FoundationPlugin extends Plugin {
  settings!: Settings;
  readonly catalog = new CatalogIndex();
  ledger!: EvidenceLedger;
  notes!: CatalogRepository;
  lessons!: LessonService;
  assessments!: AssessmentService;
  assessmentWorkflow!: AssessmentWorkflow;
  planning!: NativeGoalPlanner;
  goalEditor!: GoalEditor;
  study: NativeStudyAreas | undefined;
  private studyModal: StudyAreasModal | undefined;
  readonly gpt = new CodexProvider(productionCodexFactory(() => this.settings?.codexEntry ?? '', () => this.vaultPath()));
  private readonly liveCheck: SubscriptionLiveCheck = new SubscriptionLiveCheck(() => {
    const status = this.subscription.status(), row = status.registrations.find(r => r.id === status.selected);
    return { registration: status.selected, model: status.model, reviewed: status.includedUseReviewed,
      ready: this.running && this.settings?.provider === 'subscription' && status.connected && !status.busy && !status.cleanupFailed &&
        !status.error && row?.status === 'ready' && row.hasValidatedIdentity && row.accessReady };
  }, undefined, undefined, 1, true);
  private readonly nativeAdmission = new NativeSubscriptionAdmission(() => {
    const status = this.subscription.status(), row = status.registrations.find(r => r.id === status.selected);
    return { registration: status.selected, model: status.model, reviewed: status.includedUseReviewed,
      ready: this.running && this.ready && this.settings?.provider === 'subscription' && status.connected && !status.busy &&
        !status.cleanupFailed && !status.error && row?.status === 'ready' && row.hasValidatedIdentity && row.accessReady };
  });
  private readonly inferencePolicy = { assertReady: () => this.inferenceAdmission().assertReady() };
  private readonly assessmentPolicy = { assertReady: () => {
    if (!this.nativeAssessmentAvailable() || this.liveCheck.prepared) throw new Error('assessment_native_unavailable');
    this.nativeAdmission.assertReady();
  } };
  private readonly planningPolicy = { assertReady: () => {
    if (!this.nativeStudyAvailable() || this.liveCheck.prepared) throw new Error('planning_native_unavailable');
    this.nativeAdmission.assertReady();
  } };
  private nativeStudyAvailable(): boolean { return runtimeAtLeast(this.manifest.version, [0, 5, 2]); }
  private nativeAssessmentAvailable(): boolean { return runtimeAtLeast(this.manifest.version, [0, 3, 19]); }
  private inferenceAdmission() { return this.liveCheck.prepared ? this.liveCheck : this.nativeAdmission; }
  private liveContext: ReturnType<typeof liveCheckContextSchema.parse> | undefined;
  readonly subscription: SubscriptionControls = new SubscriptionControls(async signal => {
    assertAuthActive(signal); await requireDisposable(this.ledger.io); assertAuthActive(signal);
    const store = await openWindowsSubscriptionStore([this.vaultPath()]); assertAuthActive(signal);
    const fetcher = subscriptionNativeFetch();
    return new SubscriptionSessions(store, new SubscriptionHttpClient(fetcher), undefined, undefined,
      new SubscriptionResponseClient((url, init) => this.inferenceAdmission().fetch(fetcher)(url, init),
        this.inferencePolicy, undefined, receipt => this.liveCheck.observe(receipt), this.assessmentPolicy, this.planningPolicy));
  }, openWindowsSubscriptionBrowser, this.inferencePolicy, this.assessmentPolicy, this.planningPolicy);
  private draftNotice: Notice | undefined;
  private lessonSubmissions = new Set<string>();
  private lessonTasks = new Set<Promise<unknown>>();
  private running = true;
  private tasks: Promise<unknown> = Promise.resolve();
  private ready = false;
  private modals = new Set<Modal>();
  private changedFiles = new Map<string, { file: TAbstractFile; deleted: boolean }>();
  private refreshQueued = false;
  private installationCheck = new OwnedOperation('installation_check_in_progress');
  private settingsTab: FoundationSettings | undefined;
  private settingsWrites: Promise<void> = Promise.resolve();
  private persistedSettings: Settings | undefined;
  private assessmentModal: AssessmentModal | undefined;
  private assessmentGeneration = 0;
  private assessmentAudits = new Set<string>();
  private assessmentAuditQueued = false;
  private plannerModal: PlannerModal | undefined;
  private goalModal: GoalModal | undefined;
  private planningDirty = false;
  private readonly unloadJournal = new NativeUnloadJournal();
  async onload(): Promise<void> {
    this.running = true;
    const io = new ObsidianRecordIO(this.app.vault.adapter);
    try {
      // Check before saving settings, creating folders or registering write commands.
      await requireDisposable(io);
      if (!this.running) return;
      const saved: unknown = await this.loadData();
      if (!this.running) return;
      this.settings = settingsSchema.parse(saved === null || saved === undefined ?
        { schemaVersion: 1, learningRoot: 'Learning', writerId: newId() } : saved);
      safeRoot(this.settings.learningRoot);
      if (!(this.app.vault.adapter instanceof FileSystemAdapter)) throw new Error('Desktop filesystem adapter required');
      const ownerKey = hash({ host: hostname(), vault: this.app.vault.adapter.getBasePath() });
      this.ledger = new EvidenceLedger(io, this.settings.learningRoot, this.settings.writerId, ownerKey);
      this.notes = new CatalogRepository(new ObsidianNoteIO(this.app, this.settings.learningRoot, () => this.running), this.catalog, this.settings.learningRoot);
      await this.catalog.rebuild(this.notes.io);
      if (!this.running) return;
      await this.ledger.initialize();
      if (!this.running) return;
      const provider: SubscriptionLessonProvider = {
        identity: (id: string) => this.subscription.forLessons(hash(resolve(this.vaultPath()))).identity(id),
        open: (...args) => this.subscription.forLessons(hash(resolve(this.vaultPath()))).open(...args),
      };
      const admitted = this.nativeAdmission.wrap(provider, async (id, request) => {
        await requireDisposable(this.ledger.io);
        await verifySubscriptionCheckpoint(this.lessons.store, this.ledger, id, request);
      });
      const diagnostic = this.liveCheck.wrap(provider,
        (id, request) => verifyLiveCheckpoint(this.lessons.store, this.ledger, id, request), id => this.lessons.cancel(id));
      this.lessons = new LessonService(new LessonStore(io, this.settings.learningRoot), this.ledger, this.notes,
        new MockProvider({ delayMs: 600 }), text => {
          if (!this.running) return;
          if (text === 'Tutor is thinking…' || text === 'Tutor is replying…') {
            if (!this.draftNotice) this.draftNotice = new Notice(text, 0);
            else this.draftNotice.setMessage(text);
          } else { this.draftNotice?.hide(); this.draftNotice = undefined; new Notice(text, 5000); }
        }, this.gpt, {
          identity: id => (this.liveCheck.prepared ? diagnostic : admitted).identity(id),
          open: (...args) => (this.liveCheck.prepared ? diagnostic : admitted).open(...args),
        });
      const assessmentIO = new ObsidianAssessmentIO(this.app.vault.adapter, this.settings.learningRoot);
      const assessmentStore = new AssessmentStore(assessmentIO, this.settings.learningRoot);
      const assessmentScope = hash(resolve(this.vaultPath()));
      const assessmentProvider = this.nativeAdmission.wrapAssessment({
        identity: id => this.subscription.forAssessments(assessmentScope).identity(id),
        open: (...args) => this.subscription.forAssessments(assessmentScope).open(...args),
      }, async (...args) => {
        await verifyAssessmentCheckpoint(assessmentStore, this.ledger, this.catalog, ...args);
        const capture = await this.captureNativeAnswer(args[3].sessionId);
        if (capture.source.turnId !== args[3].turnId || capture.inputHash !== assessmentInputHash(args[3]))
          throw new Error('assessment_capture_changed');
        await this.assessmentWorkflow.checkpoint(args[3]);
        await requireDisposable(this.ledger.io);
      });
      this.assessments = new AssessmentService(assessmentStore, this.ledger, this.catalog, assessmentProvider);
      this.assessmentWorkflow = new AssessmentWorkflow(new NativeAssessmentStore(assessmentIO, this.settings.learningRoot),
        this.assessments, new MasteryService(this.ledger, assessmentStore, this.catalog), this.catalog, () => this.settings.learning,
        async action => { const path = this.catalog.path(action.source.sessionId); return path ? this.notes.io.read(path) : undefined; },
        async () => { await requireDisposable(this.ledger.io); if (!this.running || !this.ready) throw new Error('assessment_workflow_stopped'); },
        () => this.subscription.assessmentsSettled());
      this.planning = new NativeGoalPlanner(this.notes, this.ledger, assessmentStore, this.assessmentWorkflow.store,
        new MasteryService(this.ledger, assessmentStore, this.catalog), () => this.settings.learning, () => {
          if (!this.running || !this.ready) throw new Error('planner_closed');
          if (this.planningDirty || this.refreshQueued || this.changedFiles.size || this.assessmentAuditQueued)
            throw new Error('planner_refresh_pending');
        });
      this.goalEditor = new GoalEditor(this.notes, async () => {
        await requireDisposable(this.ledger.io); if (!this.running || !this.ready) throw new Error('planner_closed');
      });
      if (this.nativeStudyAvailable()) {
        const studyProvider = this.nativeAdmission.wrapPlanning({
          identity: id => this.subscription.forPlanning(assessmentScope).identity(id),
          open: (...args) => this.subscription.forPlanning(assessmentScope).open(...args),
        }, async (...args) => { await requireDisposable(this.ledger.io); await this.study!.checkpoint(...args); });
        this.study = new NativeStudyAreas(this.notes, this.studyRecordIO(), this.studySourceIO(), this.settings.writerId, ownerKey,
          () => this.settings.learning, studyProvider, async goals => planningProgress(await this.planning.plan(goals)), () => {
            if (!this.running || !this.ready) throw new Error('study_closed');
            if (this.planningDirty || this.refreshQueued || this.changedFiles.size || this.assessmentAuditQueued)
              throw new Error('planner_refresh_pending');
          }, () => this.subscription.planningSettled());
        await this.study.initialize(this.app.vault.getFiles().map(file => file.path));
      }
      await this.saveData(this.settings);
      this.persistedSettings = this.settings;
      this.ready = true;
      this.registerEvent(this.app.vault.on('create', file => this.changed(file, false)));
      this.registerEvent(this.app.vault.on('modify', file => this.changed(file, false)));
      this.registerEvent(this.app.vault.on('delete', file => this.changed(file, true)));
      this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
        if (this.study?.selectedSource(file.path) || this.study?.selectedSource(oldPath)) { this.study?.invalidate(); this.studyModal?.invalidate(); }
        if (this.studyRecordPath(file.path) || this.studyRecordPath(oldPath)) {
          this.enqueue(async () => { await this.study?.refresh(oldPath, true); await this.study?.refresh(file.path); }); return;
        }
        this.assessmentModal?.invalidate();
        const affectsPlanning = this.planningPath(file.path) || this.planningPath(oldPath);
        if (affectsPlanning) { this.invalidatePlanning(); this.planningDirty = true; }
        this.enqueue(async () => {
          this.catalog.update(oldPath); await this.ledger.refresh([oldPath, file.path]);
          await this.refreshNote(file); if (affectsPlanning) this.planningDirty = false;
        });
      }));
      this.registerEvent(this.app.workspace.on('editor-change', (_editor, view) => {
        if (view.file && this.study?.selectedSource(view.file.path)) { this.study.invalidate(); this.studyModal?.invalidate(); }
        if (this.running && view.editor && view.file?.path.startsWith(`${this.settings.learningRoot}/`)) {
          this.invalidatePlanning();
          const text = view.editor.getValue(), prior = this.catalog.entities().find(entity => this.catalog.path(entity.id) === view.file!.path);
          this.assessmentWorkflow.sourceChanged(prior?.id ?? '', text); this.assessmentModal?.invalidate();
          this.catalog.update(view.file.path, text);
          if (prior?.kind === 'session') this.queueAssessmentAudit(prior.id);
          try {
            const entity = entityFromNote(text);
            if (entity?.kind === 'session') this.lessonTask(async () => this.lessons.audit(entity.id, text));
          } catch { /* Invalid markers/YAML remain untouched; submission reports the error. */ }
        }
      }));
      this.settingsTab = new FoundationSettings(this.app, this); this.addSettingTab(this.settingsTab);
      if (this.nativeAssessmentAvailable()) {
        this.command('assess-answer', 'Assess current answer (review before sending)', () => this.openAssessment(true));
        this.command('assessment-results', 'Inspect saved assessments and progress', () => this.openAssessment(false));
        this.addCommand({ id: 'cancel-assessment', name: 'Cancel assessment', callback: () => {
          void this.trackAssessment(() => this.cancelNativeAssessment()).catch(() => { if (this.running) new Notice('Assessment cleanup could not be confirmed. Saved records are retained.'); });
        } });
      }
      if (this.nativeStudyAvailable()) {
        this.command('study-areas', 'Study areas', async () => this.openStudyAreas());
        this.command('new-study-area', 'New study area', async () => this.openStudyAreas(true));
      }
      this.command('initialize-examples', 'Initialize generic, statistics and language examples', () => this.initializeExamples());
      this.command('plan-goals', 'Plan learning goals', async () => this.openPlanner());
      this.command('new-goal', 'Create a learning goal', () => this.openGoal());
      this.command('edit-goal', 'Edit the active learning goal', async () => {
        const entity = this.activeEntity(); if (entity.kind !== 'goal') throw new Error('Open a unique goal note first.');
        await this.openGoal(entity.id);
      });
      this.command('create-session', 'Create a session record for the active domain or competency', () => this.createSession());
      this.command('inspect-record', 'Inspect active catalog/session record', () => this.inspect());
      this.command('rebuild-index', 'Rebuild catalog and evidence indexes', async () => {
        this.invalidatePlanning(); this.planningDirty = true;
        await this.catalog.rebuild(this.notes.io); await this.ledger.rebuild(); await this.ledger.recover();
        this.planningDirty = false; this.reportDiagnostics();
      });
      this.command('import-fixture', 'Import a validated evidence fixture', async () => {
        const modal = new FixtureModal(this.app, `${this.settings.learningRoot}/Fixtures/statistics.json`,
          path => this.enqueue(() => this.importPath(path)), () => this.modals.delete(modal));
        this.modals.add(modal); modal.open();
      });
      this.command('export-fixture', 'Export validated evidence for the active session', () => this.exportActive());
      this.command('storage-status', 'Inspect storage conflicts and unresolved records', async () => this.reportDiagnostics());
      this.command('start-mock-statistics', 'Start a statistics mock lesson', () => this.startLesson('statistics'));
      this.command('start-mock-language', 'Start a language mock lesson', () => this.startLesson('language'));
      this.command('start-statistics', 'Start a statistics lesson with selected provider', () => this.startSelectedLesson('statistics'));
      this.command('start-language', 'Start a language lesson with selected provider', () => this.startSelectedLesson('language'));
      // Retain historical receipt fixtures/readers; completed diagnostics are not
      // offered by current builds and cannot be rearmed through normal commands.
      const historicalLiveCheck = liveCheckContextSchema.shape.toolVersion.safeParse(this.manifest.version).success;
      if (historicalLiveCheck) {
        this.command('prepare-live-check', 'Prepare live cancellation check', () => this.prepareLiveCheck());
        this.command('finish-live-check', 'Finish live cancellation check and copy report', () => this.finishLiveCheck());
      }
      this.command('provider-status', 'Inspect legacy Codex readiness and connection', async () => this.show('Legacy Codex readiness', { gates: PROVIDER_GATES, status: this.gpt.status() }));
      this.command('subscription-status', 'Copy ChatGPT authentication report (no inference)', async () => {
        const report = { schemaVersion: 1, kind: 'phase3.native-subscription-auth', observedAt: new Date().toISOString(),
          toolVersion: this.manifest.version, platform: process.platform, nodeVersion: process.version,
          electronVersion: process.versions.electron ?? null, chromeVersion: process.versions.chrome ?? null,
          vaultIdentity: hash(resolve(this.vaultPath())), learningRoot: this.settings.learningRoot,
          exactMarkerVerified: true, ...this.subscription.diagnostic(), ...(!historicalLiveCheck ? {
            inference: 'explicit_submit_gated',
            evidence: 'This status command sends no model request. Tutoring requires explicit submission, selected personal sign-in/model, credit-off review and durable marked-vault admission. Counts do not attest unobserved activity.',
          } : {}) };
        const modal = new TextModal(this.app, 'ChatGPT authentication report', JSON.stringify(report, null, 2), () => this.modals.delete(modal), true);
        this.modals.add(modal); modal.open();
      });
      // Retain the accepted 0.3.7 diagnostic for its historical build/tests only.
      if (this.manifest.version === '0.3.7') {
        this.command('subscription-prepare-unload', 'Prepare ChatGPT unload check', async () => {
          this.unloadJournal.prepare(this.authCheckContext(), this.unloadSnapshot());
          new Notice('Unload check ready. Disable and re-enable this plugin without closing Obsidian.', 10000);
        });
        this.command('subscription-unload-report', 'Copy ChatGPT unload report (no inference)', async () => {
          const notice = new Notice('Preparing unload report…', 0);
          try {
            const report = await this.unloadJournal.collect(this.authCheckContext(), () => this.unloadSnapshot());
            if (!this.running) return;
            const modal = new TextModal(this.app, 'ChatGPT unload report', JSON.stringify(report, null, 2), () => this.modals.delete(modal), true);
            this.modals.add(modal); modal.open();
          } finally { notice.hide(); }
        });
      }
      // The accepted identity collector is pinned to its historical 0.3.8 build.
      if (this.manifest.version === '0.3.8') {
        this.command('subscription-prepare-identity', 'Prepare ChatGPT identity check', async () => {
          this.subscription.prepareIdentityCheck(this.authCheckContext(), this.lessonTasks.size);
          new Notice('Identity check ready. Sign in once with the selected saved account, then copy the identity report.', 10000);
        });
        this.command('subscription-identity-report', 'Copy ChatGPT identity report (no inference)', async () => {
          const report = this.subscription.identityCheckReport(this.authCheckContext(), this.lessonTasks.size);
          const modal = new TextModal(this.app, 'ChatGPT identity report', JSON.stringify(report, null, 2), () => this.modals.delete(modal), true);
          this.modals.add(modal); modal.open();
        });
      }
      // These run outside the ordinary command queue so Disconnect can interrupt
      // a pending browser consent. They are still tracked for unload/settled.
      for (const [action, name] of [['load', 'Load local ChatGPT sign-ins'], ['sign_in', 'Sign in to ChatGPT'],
        ['connect', 'Connect selected ChatGPT sign-in'], ['disconnect', 'Disconnect ChatGPT'], ['sign_out', 'Sign out selected ChatGPT sign-in']] as const)
        this.addCommand({ id: `subscription-${action}`, name, callback: () => {
          void this.subscriptionControl(action).catch(error => { if (this.running) new Notice(error instanceof Error ? error.message : 'ChatGPT action failed'); });
        } });
      this.command('provider-preflight', 'Check installed GPT CLI (no authentication or model request)', () => this.checkProviderInstallation());
      this.addCommand({ id: 'preview-context', name: 'Preview bounded lesson context (local; sends nothing)', callback: () => {
        const source = this.app.workspace.getActiveViewOfType(MarkdownView)?.editor.getValue();
        this.lessonTask(() => this.previewContext(source));
      } });
      this.command('inspect-submitted-context', 'Inspect exact saved GPT request and context manifest', async () => {
        const entity = this.activeEntity();
        const loaded = entity.kind === 'session' ? await this.lessons.store.load(entity.id) : undefined;
        if (!loaded || loaded.state.schemaVersion === 1 || !loaded.state.request) throw new Error('No saved GPT request in this lesson');
        this.show('Exact saved GPT request', loaded.state.request);
      });
      this.addCommand({ id: 'select-source-excerpt', name: 'Include selected source excerpt in new GPT lessons', callback: () => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view?.file) return;
        const source = view.editor.getValue(), start = view.editor.posToOffset(view.editor.getCursor('from')), end = view.editor.posToOffset(view.editor.getCursor('to'));
        this.lessonTask(async () => {
          const entity = entityFromNote(source);
          if (!entity || !['domain', 'goal', 'competency', 'concept'].includes(entity.kind) || this.catalog.path(entity.id) !== view.file!.path || end <= start || bytes(source.slice(start, end)) > 2048)
            throw new Error('Select at most 2 KiB in a unique indexed definition/source note.');
          await this.updateProviderSettings({ contextSelection: { ...this.settings.contextSelection,
            excerpts: [...this.settings.contextSelection.excerpts.filter(e => e.id !== entity.id), { id: entity.id, start, end, hash: textHash(source.slice(start, end)) }] } });
          new Notice('Selected excerpt saved locally for new GPT lessons.');
        });
      } });
      // Capture the editor synchronously at invocation, before any queue or disk operation.
      for (const [id, name, fresh] of [
        ['submit-mock-answer', 'Submit mock lesson answer', false],
        ['new-mock-attempt', 'Submit as new mock attempt', true],
        ['submit-answer', 'Submit lesson answer', false],
        ['submit-live-cancel', 'Submit live cancellation check', false],
        ['new-attempt', 'Submit as new attempt (may send GPT again)', true],
      ] as const) if (id !== 'submit-live-cancel' || historicalLiveCheck) this.addCommand({ id, name, callback: () => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView), source = view?.editor.getValue();
        try {
          const entity = source === undefined ? undefined : entityFromNote(source);
          if (entity?.kind !== 'session' || !view?.file || this.catalog.path(entity.id) !== view.file.path)
            throw new Error('Open the unique lesson in an editable Markdown view');
          if (this.lessonSubmissions.has(entity.id)) { new Notice('Tutor is already replying. No second answer was submitted.'); return; }
          this.lessonSubmissions.add(entity.id);
          this.lessonTask(async () => {
            try {
              if (id === 'submit-live-cancel') {
                const state = (await this.lessons.store.load(entity.id))?.state;
                if (this.liveCheck.cancellationOnly) {
                  if (entity.id !== this.liveCheck.lessonId || state?.schemaVersion !== 3 || state.attemptCount !== 0 || state.attempt)
                    throw new Error('Use the fresh lesson prepared for this cancellation check; do not resend an existing attempt.');
                } else {
                  if (entity.id !== this.liveCheck.lessonId || state?.schemaVersion !== 3 || state.attemptCount !== 1 ||
                    state.attempt?.status !== 'inserted' || !state.dialog?.next) throw new Error('The live check needs its first saved reply and next question.');
                  this.liveCheck.cancelNextResponse(entity.id);
                }
              }
              await this.lessons.submit(entity.id, source, fresh);
            }
            finally { this.lessonSubmissions.delete(entity.id); }
          });
        } catch (error) { new Notice(String(error)); }
      } });
      for (const [id, name, action] of [
        ['cancel-mock-turn', 'Cancel mock continuation', (id: string) => { this.lessons.cancel(id); return Promise.resolve(); }],
        ['pause-mock-lesson', 'Pause mock lesson', (id: string) => this.lessons.lifecycle(id, 'paused')],
        ['resume-mock-lesson', 'Resume mock lesson', (id: string) => this.lessons.resume(id)],
        ['complete-mock-lesson', 'Complete mock lesson', (id: string) => this.lessons.lifecycle(id, 'completed')],
        ['cancel-turn', 'Cancel tutor continuation', (id: string) => { this.lessons.cancel(id); return Promise.resolve(); }],
        ['pause-lesson', 'Pause lesson', (id: string) => this.lessons.lifecycle(id, 'paused')],
        ['resume-lesson', 'Resume lesson (recover without resending uncertain GPT)', (id: string) => this.lessons.resume(id)],
        ['complete-lesson', 'Complete lesson', (id: string) => this.lessons.lifecycle(id, 'completed')],
      ] as const) this.addCommand({ id, name, callback: () => {
        try {
          const entity = this.activeEntity();
          if (entity.kind !== 'session') throw new Error('Open a mock lesson first');
          this.lessonTask(() => action(entity.id));
        } catch (error) { new Notice(String(error)); }
      } });
      this.command('open-recent-mock-lesson', 'Open most recent mock lesson (without submitting)', async () => {
        const sessions = this.catalog.entities().filter(e => e.kind === 'session').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        for (const session of sessions.slice(0, 50)) if (await this.lessons.store.load(session.id)) {
          const path = await this.lessons.reopen(session.id); await this.openPath(path); return;
        }
        throw new Error('No mock lesson among the 50 most recent sessions; open its note directly');
      });
      if (this.ledger.diagnostics().length || this.catalog.diagnostics().length) this.reportDiagnostics();
    } catch (error) {
      if (this.running) new Notice(`${this.manifest.name}: ${error instanceof Error ? error.message : String(error)}`, 10000);
    }
  }
  onunload(): void {
    this.liveCheck.close(); this.nativeAdmission.close();
    try { this.unloadJournal.begin(this.unloadSnapshot()); }
    catch { new Notice('Unload report could not be recorded. Provider cleanup will still run.', 10000); }
    this.running = false; this.ready = false;
    this.planning?.stop(); this.study?.stop();
    this.settingsTab?.dispose();
    this.cancelAssessmentWork(); this.assessmentWorkflow?.stop();
    this.lessons?.stop(); this.draftNotice?.hide(); this.draftNotice = undefined;
    const receipt = (failure: string | null) => {
      try { this.unloadJournal.finish(this.unloadSnapshot(cleanup), failure); }
      catch { new Notice('Unload report could not be recorded. Retain existing files and report this message.', 10000); }
    };
    const cleanup: Promise<void> = this.stopProviderTasks().then(() => receipt(null), () => {
      receipt('oauth_cleanup_failed');
      new Notice('GPT cleanup could not be confirmed. Retain local authentication records and report the status before reconnecting.', 10000);
    });
    this.lessonTasks.add(cleanup); void cleanup.finally(() => this.lessonTasks.delete(cleanup));
    for (const modal of this.modals) modal.close(); this.modals.clear();
    this.changedFiles.clear(); this.refreshQueued = false;
    this.assessmentAudits.clear(); this.assessmentAuditQueued = false;
  }
  async settled(): Promise<void> {
    let current: Promise<unknown>;
    do { current = this.tasks; await current; } while (current !== this.tasks);
    if (this.ledger) await this.ledger.settled();
    await Promise.allSettled([...this.lessonTasks]);
    if (this.lessons) await this.lessons.settled();
    if (this.assessmentWorkflow) await this.assessmentWorkflow.settled();
    await this.study?.settled();
    await this.settingsWrites;
  }
  private lessonTask(operation: () => Promise<void>): void {
    const task = (async () => {
      if (!this.running || !this.ready) return;
      await requireDisposable(this.ledger.io);
      if (this.running) await operation();
    })().catch(error => {
      if (this.running) new Notice(`Lesson: ${error instanceof Error ? error.message : String(error)}`, 10000);
    });
    this.lessonTasks.add(task); void task.finally(() => this.lessonTasks.delete(task));
  }
  private async openPath(path: string): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (this.running && file instanceof TFile) await this.app.workspace.getLeaf(false).openFile(file);
  }
  private async startLesson(pack: 'statistics' | 'language'): Promise<void> {
    await this.initializeExamples();
    const session = { ...exampleSession(pack), name: `${pack} mock lesson`, mode: 'guided' as const };
    await this.openPath(await this.lessons.start(session, pack));
  }
  private async startSelectedLesson(pack: 'statistics' | 'language'): Promise<void> {
    if (this.settings.provider === 'mock') return this.startLesson(pack);
    if (this.settings.provider === 'subscription') {
      if (liveCheckContextSchema.shape.toolVersion.safeParse(this.manifest.version).success)
        throw new Error('This historical build permits only its prepared live check.');
      const session = { ...exampleSession(pack), name: `${pack} lesson`, mode: 'guided' as const };
      this.nativeAdmission.assertReady();
      this.subscription.forLessons(hash(resolve(this.vaultPath()))).identity(session.id);
      await this.initializeExamples();
      await this.openPath(await this.lessons.start(session, pack, 'dialog', { provider: 'subscription', selection: this.settings.contextSelection }));
      return;
    }
    this.gpt.assertReady(this.settings.modelId);
    await this.initializeExamples();
    const session = { ...exampleSession(pack), name: `${pack} lesson`, mode: 'guided' as const };
    await this.openPath(await this.lessons.start(session, pack, 'dialog', { modelId: this.settings.modelId, selection: this.settings.contextSelection }));
  }
  private vaultPath(): string {
    if (!(this.app.vault.adapter instanceof FileSystemAdapter)) throw new Error('Desktop filesystem adapter required');
    return this.app.vault.adapter.getBasePath();
  }
  private async prepareLiveCheck(): Promise<void> {
    await requireDisposable(this.ledger.io);
    if (!this.running || !this.ready || this.lessonTasks.size || this.liveCheck.prepared || this.subscription.lifecycleSnapshot().modelRequests)
      throw new Error('Live check preparation refused; finish existing work and retain its report.');
    const context = liveCheckContextSchema.parse(this.authCheckContext());
    const session = { ...exampleSession('statistics'), name: this.liveCheck.cancellationOnly ? 'Live cancellation check' : 'Live tutoring check', mode: 'guided' as const };
    this.liveCheck.prepare(session.id); this.liveContext = context;
    try {
      // Readiness/catalog checked before any example/lesson writes. This check
      // uses only the visible question, typed answer and at most one prior turn.
      this.subscription.forLessons(hash(resolve(this.vaultPath()))).identity(session.id);
      await this.initializeExamples(); this.liveCheck.assertReady();
      const path = await this.lessons.start(session, 'statistics', 'dialog', { provider: 'subscription', selection: { definitionIds: [], excerpts: [] } });
      await this.openPath(path);
      new Notice(this.liveCheck.cancellationOnly ?
        'Cancellation check ready. Write below You 1, then Submit live cancellation check once. It stops automatically on first text. Finish and copy the report afterward; expires in 15 minutes.' :
        'Stream diagnostic ready. Write below You 1, then Submit lesson answer once. Finish and copy the report afterward; expires in 15 minutes.', 10000);
    } catch (error) { this.liveCheck.close(); throw error; }
  }
  liveCheckStatus(): string {
    if (!liveCheckContextSchema.shape.toolVersion.safeParse(this.manifest.version).success)
      return 'ChatGPT is available in this marked Windows test vault. Connect a personal sign-in, choose a model and confirm credit use is off. Use Study areas to plan a new subject, or start a statistics or language lesson. Requests run only from explicit action buttons.';
    if (!this.liveCheck.prepared) return 'General tutoring is gated. Prepare live cancellation check opens a fresh lesson for one request, cancelled automatically on first text, with no selected notes.';
    const count = `${this.liveCheck.requests}/${this.liveCheck.requestLimit}`;
    return this.liveCheck.active && this.liveCheck.requests < this.liveCheck.requestLimit ? `Live check ready: ${count} requests sent. Only its prepared lesson can send.` :
      `Live check closed or request limit reached: ${count} requests sent. Finish live cancellation check and copy report collects the result.`;
  }
  private async finishLiveCheck(): Promise<void> {
    const id = this.liveCheck.lessonId, preparedContext = this.liveContext;
    if (!id || !preparedContext) throw new Error('No live check was prepared in this plugin instance.');
    this.liveCheck.close();
    await this.subscriptionControl('disconnect'); await this.lessons.settled(); await this.ledger.settled();
    const path = this.catalog.path(id);
    if (!path) throw new Error('Live check lesson missing; retain its records.');
    const before = await this.notes.io.read(path), entity = entityFromNote(before);
    const beforeRequests = this.subscription.lifecycleSnapshot().modelRequests;
    const recovery = new LessonService(this.lessons.store, this.ledger, this.notes);
    let recoveryRefusedResend = false;
    try { await recovery.resume(id); }
    catch (error) { recoveryRefusedResend = error instanceof Error && error.message.startsWith('GPT delivery may be uncertain.'); }
    finally { recovery.stop(); await recovery.settled(); }
    await Promise.allSettled([...this.lessonTasks]); await this.lessons.settled(); await this.ledger.settled();
    const after = await this.notes.io.read(path), status = this.subscription.status();
    const report = nativeLiveReportSchema.parse({ schemaVersion: 1,
      kind: this.liveCheck.cancellationOnly ? 'phase3.native-cancellation-report' : 'phase3.native-live-report', ...this.liveCheck.receipt(),
      preparedContext, context: this.authCheckContext(), observedAt: new Date().toISOString(),
      modelRequests: this.subscription.lifecycleSnapshot().modelRequests, disconnected: !status.connected,
      cleanupFailed: status.cleanupFailed, workSettled: this.lessonTasks.size === 0 && status.busy === null,
      recoveryRefusedResend, recoveryPreservedAuthoredText: !!entity && updateOwned(after, entity) === before,
      recoverySentNothing: beforeRequests === this.subscription.lifecycleSnapshot().modelRequests,
      audit: await auditLiveLesson(this.lessons.store, this.ledger, id, after, this.liveCheck.cancellationOnly) });
    if (!this.running) return;
    const modal = new TextModal(this.app, this.liveCheck.cancellationOnly ? 'Live cancellation check report' : 'Live tutoring check report',
      JSON.stringify(report, null, 2), () => this.modals.delete(modal), true);
    this.modals.add(modal); modal.open();
  }
  private authCheckContext() {
    return { toolVersion: this.manifest.version, platform: process.platform, nodeVersion: process.version,
      electronVersion: process.versions.electron ?? null, chromeVersion: process.versions.chrome ?? null,
      vaultIdentity: hash(resolve(this.vaultPath())), learningRoot: this.settings.learningRoot, exactMarkerVerified: true };
  }
  private unloadSnapshot(excluded?: Promise<unknown>) {
    return { auth: this.subscription.lifecycleSnapshot(), pendingTasks: [...this.lessonTasks].filter(task => task !== excluded).length };
  }
  async checkProviderInstallation(signal?: AbortSignal): Promise<void> {
    await requireDisposable(this.ledger.io);
    if (signal) assertAuthActive(signal);
    if (!this.running) return;
    const result = await this.installationCheck.run(signal => preflightCodex(this.settings.codexEntry, this.vaultPath(), signal));
    if (this.running) this.show('GPT installation', { ...result, gates: PROVIDER_GATES });
  }
  private async stopProviderTasks(): Promise<void> {
    this.liveCheck.close(); this.nativeAdmission.close();
    this.lessons?.cancelSubscription(); this.cancelAssessmentWork(); this.study?.cancel();
    const results = await Promise.allSettled([this.installationCheck.cancel(), this.gpt.disconnect(), this.subscription.disconnect(), this.lessons?.settled(), this.assessmentWorkflow?.settled(), this.study?.settled()]);
    for (const result of results) if (result.status === 'rejected') throw result.reason;
  }
  private async captureNativeAnswer(sessionId: string) {
    const path = this.catalog.path(sessionId), loaded = await this.lessons.store.load(sessionId);
    if (!path || !loaded) throw new Error('assessment_current_answer_required');
    const text = await this.notes.io.read(path); this.catalog.update(path, text);
    const capture = captureAssessmentSource(loaded.state, text);
    if (capture.source.sessionId !== sessionId || (await this.lessons.store.load(sessionId))?.digest !== loaded.digest)
      throw new Error('assessment_current_answer_required');
    return capture;
  }
  private invalidatePlanning(): void {
    this.planning?.invalidate(); this.plannerModal?.invalidate(); this.study?.invalidate(); this.studyModal?.invalidate();
  }
  private studyRecordIO() { return new ObsidianStudyIO(this.app.vault.adapter as FileSystemAdapter, this.settings.learningRoot); }
  private studySourceIO() { return new ObsidianStudySourceIO(this.app); }
  private studyRecordPath(path: string): boolean {
    return path.startsWith(`${this.settings.learningRoot}/Records/`) && /^Study(?:Attempts|Planning|Approvals|Policies|Lessons)(?:\/|$)/.test(path.slice(`${this.settings.learningRoot}/Records/`.length));
  }
  private openStudyAreas(create = false): void {
    if (!this.study) throw new Error('study_closed');
    if (this.studyModal) { new Notice('Study areas is already open.'); return; }
    const modal = new StudyAreasModal(this.app, { native: this.study, task: operation => this.planningTask(operation), closed: () => {
      this.modals.delete(modal); if (this.studyModal === modal) this.studyModal = undefined;
      const cleanup = this.study!.settled(); this.lessonTasks.add(cleanup);
      void cleanup.finally(() => this.lessonTasks.delete(cleanup)).catch(() => {});
    } }, undefined, create);
    this.studyModal = modal; this.modals.add(modal); modal.open();
  }
  private planningPath(path: string): boolean {
    if (this.studyRecordPath(path)) return false;
    const cache = `${this.settings.learningRoot}/Records/Cache`;
    return path.startsWith(`${this.settings.learningRoot}/`) && path !== cache && !path.startsWith(`${cache}/`);
  }
  private planningTask<T>(operation: () => Promise<T>): Promise<T> {
    const task = Promise.resolve().then(async () => {
      await requireDisposable(this.ledger.io);
      // Modal actions run outside the serial notification queue. Wait for that
      // queue, never for lessonTasks (which includes this action itself).
      let pending: Promise<unknown>;
      do { pending = this.tasks; await pending; } while (pending !== this.tasks);
      await this.assessmentWorkflow.settled(); await this.ledger.settled();
      if (!this.running || !this.ready) throw new Error('planner_closed');
      return operation();
    });
    this.lessonTasks.add(task); void task.finally(() => this.lessonTasks.delete(task)).catch(() => {}); return task;
  }
  private openPlanner(): void {
    if (this.plannerModal) { new Notice('The goal planner is already open.'); return; }
    const modal = new PlannerModal(this.app, {
      catalog: this.catalog, plan: ids => this.planning.plan(ids), choose: (plan, id, override) => this.planning.choose(plan, id, override),
      current: plan => this.planning.isCurrent(plan), start: (plan, choice, active) => this.startPlannedLesson(plan, choice, active),
      open: async id => { const path = this.catalog.path(id); if (!path) throw new Error('planner_source_unavailable'); await this.openPath(path); },
      edit: id => this.openGoal(id), task: operation => this.planningTask(operation),
      closed: () => {
        this.planning.invalidate(); if (this.plannerModal === modal) this.plannerModal = undefined; this.modals.delete(modal);
      },
    });
    this.plannerModal = modal; this.modals.add(modal); modal.open();
  }
  private async openGoal(id?: string): Promise<void> {
    if (this.goalModal) { new Notice('A goal editor is already open.'); return; }
    const draft = id ? await this.goalEditor.edit(id) : this.goalEditor.create();
    if (!this.running || !this.ready) return;
    const modal = new GoalModal(this.app, draft, {
      catalog: this.catalog, editor: this.goalEditor, task: operation => this.planningTask(operation),
      saved: path => {
        this.invalidatePlanning(); const goal = this.catalog.atPath(path);
        if (goal?.kind === 'goal') this.plannerModal?.useGoal(goal.id);
        new Notice('Goal saved.');
      },
      closed: () => { if (this.goalModal === modal) this.goalModal = undefined; this.modals.delete(modal); },
    });
    this.goalModal = modal; this.modals.add(modal); modal.open();
  }
  private async startPlannedLesson(plan: CandidatePlan, supplied: ActivityChoice, active: () => void): Promise<void> {
    const choice = await this.planning.choose(plan, supplied.candidate.id, supplied.override);
    if (hash(choice) !== hash(supplied)) throw new Error('planner_selection_stale');
    active();
    const pack = planningLessonPack(choice.candidate.competencyId), competency = this.catalog.resolve(choice.candidate.competencyId, 'competency');
    const goal = this.catalog.resolve(choice.candidate.goalIds[0] ?? '', 'goal');
    if (!pack || competency?.kind !== 'competency' || goal?.kind !== 'goal' || goal.status !== 'active' ||
        competency.domainId !== goal.domainId || competency.domainId !== seedId(`${pack}:domain`))
      throw new Error('planner_lesson_unsupported');
    const session = { ...exampleSession(pack), name: competency.name, mode: 'guided' as const,
      goalId: goal.id, targetCompetencyIds: [competency.id] };
    const provider = this.settings.provider, selection = structuredClone(this.settings.contextSelection);
    const guard = () => {
      active();
      if (!this.running || !this.ready || !this.planning.isCurrent(plan) || this.settings.provider !== provider ||
          hash(this.settings.contextSelection) !== hash(selection)) throw new Error('planner_selection_stale');
    };
    await requireDisposable(this.ledger.io); guard();
    if (provider === 'codex') throw new Error('planner_provider_unavailable');
    if (provider === 'subscription') {
      try {
        this.nativeAdmission.assertReady(); this.subscription.forLessons(hash(resolve(this.vaultPath()))).identity(session.id);
      } catch { throw new Error('planner_subscription_selection_required'); }
    }
    const path = await this.lessons.start(session, pack, 'dialog', provider === 'subscription' ? { provider: 'subscription', selection } : undefined, guard);
    await this.openPath(path);
  }
  private trackAssessment<T>(operation: () => Promise<T>): Promise<T> {
    this.invalidatePlanning();
    const task = Promise.resolve().then(operation); this.lessonTasks.add(task);
    void task.finally(() => { this.invalidatePlanning(); this.lessonTasks.delete(task); }).catch(() => {}); return task;
  }
  private cancelAssessmentWork(): void {
    this.invalidatePlanning();
    this.assessmentGeneration++; this.assessmentWorkflow?.cancel(); this.subscription.cancelAssessments();
  }
  private async cancelNativeAssessment(): Promise<void> {
    this.cancelAssessmentWork(); await this.assessmentWorkflow?.settled();
  }
  private async submitNativeAssessment(draft: AssessmentDraft): Promise<unknown> {
    const generation = this.assessmentGeneration;
    await requireDisposable(this.ledger.io);
    const current = await this.captureNativeAnswer(draft.action.source.sessionId);
    if (!this.running || generation !== this.assessmentGeneration) throw new Error('assessment_cancelled');
    if (hash(current.source) !== hash(draft.action.source) || current.inputHash !== draft.action.inputHash) throw new Error('assessment_capture_changed');
    this.assessmentPolicy.assertReady();
    this.subscription.forAssessments(hash(resolve(this.vaultPath()))).identity(draft.action.source.sessionId);
    return this.assessmentWorkflow.submit(draft);
  }
  private async openAssessment(fresh: boolean): Promise<void> {
    if (this.assessmentModal) { new Notice('An assessment window is already open.'); return; }
    const entity = this.activeEntity();
    if (entity.kind !== 'session') throw new Error('Open the lesson whose answer or saved assessments you want to inspect.');
    const initial = fresh ? await this.captureNativeAnswer(entity.id).catch(error => {
      throw new Error(assessmentErrorMessage(error));
    }) : undefined;
    if (!this.running) return;
    if (fresh && !nativeAssessmentChoices(this.catalog, entity.id).length)
      throw new Error('This lesson has no configured assessment competency. The current interface supports the statistics and language example rubrics.');
    const modal = new AssessmentModal(this.app, entity.id, {
      workflow: this.assessmentWorkflow, choices: () => nativeAssessmentChoices(this.catalog, entity.id),
      capture: () => this.captureNativeAnswer(entity.id),
      prepare: (capture, selection) => prepareNativeAssessment(this.catalog, capture, selection, this.ledger.writerId, this.ledger.ownerKey),
      submit: draft => this.submitNativeAssessment(draft),
      task: operation => {
        const generation = this.assessmentGeneration;
        return this.trackAssessment(async () => {
          await requireDisposable(this.ledger.io); if (!this.running || !this.ready) throw new Error('assessment_workflow_stopped');
          if (generation !== this.assessmentGeneration) throw new Error('assessment_cancelled');
          return operation();
        });
      },
      cancel: () => this.trackAssessment(() => this.cancelNativeAssessment()),
      closed: () => { if (this.assessmentModal === modal) this.assessmentModal = undefined; this.modals.delete(modal); },
    }, initial);
    this.assessmentModal = modal; this.modals.add(modal); modal.open();
  }
  private queueAssessmentAudit(sessionId: string): void {
    if (!this.running || !this.ready) return;
    this.assessmentAudits.add(sessionId); if (this.assessmentAuditQueued) return;
    this.assessmentAuditQueued = true;
    this.enqueue(async () => {
      const ids = [...this.assessmentAudits]; this.assessmentAudits.clear(); this.assessmentAuditQueued = false;
      for (const id of ids) await this.assessmentWorkflow.auditSession(id);
    });
  }
  async updateProviderSettings(changes: Partial<Pick<Settings, 'provider' | 'modelId' | 'codexEntry' | 'contextSelection'>>): Promise<void> {
    await this.writeSettings(async current => {
      this.liveCheck.close(); this.nativeAdmission.close(); this.lessons?.cancelSubscription(); this.cancelAssessmentWork(); this.study?.cancel();
      await this.assessmentWorkflow?.settled(); await this.study?.settled();
      const next = settingsSchema.parse({ ...current, ...changes });
      if (changes.provider !== undefined && changes.provider !== current.provider || changes.codexEntry !== undefined && changes.codexEntry !== current.codexEntry)
        await this.stopProviderTasks();
      if (changes.modelId !== undefined) this.gpt.selectModel(changes.modelId);
      return next;
    });
  }
  async updateLearningSettings(value: unknown): Promise<void> {
    const learning = parseLearningPreferences(value);
    await this.writeSettings(current => ({ ...current, learning }));
    this.assessmentModal?.invalidate();
    this.invalidatePlanning();
  }
  /** Serialize local settings writes so provider/context/folder saves cannot
   * discard learning rules. A pending folder change still needs a reload. */
  private writeSettings(update: (current: Settings) => Settings | Promise<Settings>): Promise<void> {
    const task = this.settingsWrites.then(async () => {
      if (!this.running || !this.ready) throw new Error('settings_unavailable');
      await requireDisposable(this.ledger.io);
      if (!this.running) throw new Error('settings_unavailable');
      const next = settingsSchema.parse(await update(this.persistedSettings ?? this.settings));
      if (!this.running) throw new Error('settings_unavailable');
      await this.saveData(next); this.persistedSettings = next;
      if (this.running) this.settings = { ...next, learningRoot: this.settings.learningRoot };
    });
    this.settingsWrites = task.catch(() => {});
    return task;
  }
  async providerControl(action: 'connect' | 'sign_in' | 'disconnect', signal?: AbortSignal): Promise<void> {
    await requireDisposable(this.ledger.io);
    if (signal) assertAuthActive(signal);
    if (!this.running) return;
    if (action === 'disconnect') await this.stopProviderTasks();
    else if (action === 'connect') await this.gpt.connect();
    else await this.gpt.signIn(url => { window.open(url); });
    if (!this.running) await this.gpt.disconnect();
  }
  async subscriptionControl(action: SubscriptionControlAction | 'disconnect' | 'select' | 'model' | 'review_included' | 'refresh_models', value = '', signal?: AbortSignal): Promise<void> {
    const task = (async () => {
      if (action !== 'review_included') { this.liveCheck.close(); this.nativeAdmission.close(); }
      if (action !== 'review_included') this.lessons?.cancelSubscription();
      if (action !== 'review_included') { this.cancelAssessmentWork(); this.study?.cancel(); }
      if (action === 'disconnect') {
        const results = await Promise.allSettled([this.subscription.disconnect(), this.lessons?.settled(), this.assessmentWorkflow?.settled(), this.study?.settled()]);
        for (const result of results) if (result.status === 'rejected') throw result.reason;
        return;
      }
      await requireDisposable(this.ledger.io); if (!this.running) return;
      if (signal) assertAuthActive(signal);
      if (action !== 'review_included') await this.lessons?.settled();
      if (action !== 'review_included') { await this.assessmentWorkflow?.settled(); await this.study?.settled(); }
      if (!this.running) return;
      if (signal) assertAuthActive(signal);
      if (action === 'select') await this.subscription.select(value);
      else if (action === 'model') this.subscription.selectModel(value);
      else if (action === 'refresh_models') await this.subscription.refreshModels();
      else if (action === 'review_included') this.subscription.forLessons(hash(resolve(this.vaultPath()))).reviewPersonalCreditsOff();
      else await this.subscription.act(action);
      if (!this.running) await this.subscription.disconnect();
    })();
    this.lessonTasks.add(task);
    try { await task; } finally { this.lessonTasks.delete(task); }
  }
  private async previewContext(source?: string): Promise<void> {
    if (source === undefined) throw new Error('Open a lesson in an editable Markdown view');
    const entity = entityFromNote(source);
    if (entity?.kind !== 'session') throw new Error('Open a lesson first');
    const loaded = await this.lessons.store.load(entity.id);
    if (!loaded) throw new Error('Lesson record missing');
    const state = loaded.state, identity = state.dialog?.next ? { ...state, ...state.dialog.next, dialog: { turn: state.dialog.next.turn } } : state;
    const input = readLesson(source, identity), now = new Date().toISOString();
    const content = { schemaVersion: 1, kind: 'snapshot', id: newId(), createdAt: now, updatedAt: now, sessionId: entity.id,
      turnId: identity.turnId, exerciseId: identity.exerciseId, submissionId: newId(), submittedAt: now,
      exerciseText: input.exerciseText, responseText: input.responseText, assistance: 'independent', contextKey: 'gpt.preview.v1' };
    const snapshot = snapshotSchema.parse({ ...content, contentHash: snapshotHash(content) });
    const bundle = state.schemaVersion === 3 ? await buildSubscriptionContext(snapshot, state.domainId, state.selection, state.provider, this.notes) :
      await buildTutorContext(snapshot, state.domainId, state.schemaVersion === 2 ? state.selection : this.settings.contextSelection, this.notes);
    this.show('Local context preview — unsent (recent turns omitted from preview)', bundle);
  }
  private enqueue(operation: () => Promise<void>): void {
    this.tasks = this.tasks.then(async () => {
      if (this.running && this.ready) {
        await requireDisposable(this.ledger.io);
        if (this.running) await operation();
      }
    }).catch(error => {
      if (this.running) new Notice(`${this.manifest.name}: ${error instanceof Error ? error.message : String(error)}`, 10000);
    });
  }
  private command(id: string, name: string, callback: () => Promise<void>): void {
    this.addCommand({ id, name, callback: () => this.enqueue(callback) });
  }
  private changed(file: TAbstractFile, deleted: boolean): void {
    // Folder creation is not a missing record: RecordIO.stat intentionally
    // describes files only. Keep deletion handling conservative for lost data.
    if (!deleted && !(file instanceof TFile)) return;
    if (this.studyRecordPath(file.path)) { this.enqueue(async () => this.study?.refresh(file.path, deleted)); return; }
    if (this.study?.selectedSource(file.path)) { this.study.invalidate(); this.studyModal?.invalidate(); }
    if (!file.path.startsWith(`${this.settings.learningRoot}/`)) return;
    if (this.planningPath(file.path)) this.invalidatePlanning();
    this.assessmentModal?.invalidate();
    const prior = this.catalog.entities().find(entity => this.catalog.path(entity.id) === file.path);
    if (prior?.kind === 'session') {
      if (deleted) this.assessmentWorkflow.sourceChanged(prior.id, undefined);
    }
    const records = `${this.settings.learningRoot}/Records/`;
    if (file.path.startsWith(records) && !['Events/', 'Responses/', 'Commits/', 'Conflicts/'].some(folder => file.path.startsWith(records + folder))) return;
    this.planningDirty = true;
    this.changedFiles.set(file.path, { file, deleted });
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    this.enqueue(async () => {
      const files = [...this.changedFiles]; this.changedFiles.clear(); this.refreshQueued = false;
      await this.ledger.refresh(files.map(([path]) => path));
      for (const [path, entry] of files) {
        const prior = this.catalog.entities().find(entity => this.catalog.path(entity.id) === path);
        if (entry.deleted) this.catalog.update(path); else await this.refreshNote(entry.file);
        if (prior?.kind === 'session') this.queueAssessmentAudit(prior.id);
      }
      this.planningDirty = false;
    });
  }
  private async refreshNote(file: TAbstractFile): Promise<void> {
    if (file instanceof TFile && file.extension === 'md' && file.path.startsWith(`${this.settings.learningRoot}/`) &&
        !file.path.startsWith(`${this.settings.learningRoot}/Records/`)) {
      const text = await this.notes.io.read(file.path); this.catalog.update(file.path, text);
      try {
        const entity = entityFromNote(text);
        if (entity?.kind === 'session') { this.assessmentWorkflow.sourceChanged(entity.id, text); this.queueAssessmentAudit(entity.id); }
      } catch { /* Catalog diagnostics retain malformed source; assessment reads refuse it. */ }
    }
  }
  private show(title: string, value: unknown, copy = false): void {
    if (!this.running) return;
    const modal = new TextModal(this.app, title, JSON.stringify(value, null, 2), () => this.modals.delete(modal), copy);
    this.modals.add(modal); modal.open();
  }
  private reportDiagnostics(): void {
    const catalog = this.catalog.diagnostics(), records = this.ledger.diagnostics();
    this.show('Foundation storage status', { catalog: catalog.slice(0, 100), records: records.slice(0, 100),
      totalCatalogIssues: catalog.length, totalRecordIssues: records.length,
      providerTerms: 'unverified', authenticationLifecycle: 'unverified', productionIsolation: 'unverified' }, true);
  }
  private async initializeExamples(): Promise<void> {
    let created = 0;
    for (const note of examples()) {
      if (this.catalog.entities().some(e => e.id === note.entity.id)) continue;
      await this.notes.create(note.entity, note.body); created++;
    }
    new Notice(`Created ${created} example definitions; existing notes were preserved.`);
  }
  private activeEntity() {
    const file = this.app.workspace.getActiveFile();
    if (!file) throw new Error('Open a catalog or session note first');
    const entity = this.catalog.entities().find(e => this.catalog.path(e.id) === file.path);
    if (!entity) throw new Error('Active note has no unique valid tutor ID');
    return entity;
  }
  private async createSession(): Promise<void> {
    const entity = this.activeEntity();
    const domainId = entity.kind === 'domain' ? entity.id : 'domainId' in entity ? entity.domainId : undefined;
    if (!domainId) throw new Error('Open a domain or competency note');
    const domain = this.catalog.resolve(domainId, 'domain');
    if (domain?.kind !== 'domain') throw new Error('Domain is unresolved');
    const targets = entity.kind === 'competency' ? [entity.id] : entity.kind === 'goal' ? entity.targetCompetencyIds : this.catalog.entities()
      .filter(e => e.kind === 'competency' && e.domainId === domainId).map(e => e.id).slice(0, 128);
    const session = { ...exampleSession(domain.pack.id), domainId, targetCompetencyIds: targets, name: `${domain.name} session`,
      ...(entity.kind === 'goal' ? { goalId: entity.id } : {}) };
    const path = await this.notes.create(session, `# ${session.name}\n\nSession record only. Write your notes here.\n\n${targets.map(id => `[[../Competencies/${id}|Competency]]`).join('\n')}\n`);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (this.running && file instanceof TFile) await this.app.workspace.getLeaf(false).openFile(file);
  }
  private async inspect(): Promise<void> {
    const entity = this.activeEntity();
    const ids = entity.kind === 'competency' ? [entity.id] : entity.kind === 'session' || entity.kind === 'goal' ? entity.targetCompetencyIds :
      entity.kind === 'concept' ? entity.competencyIds : [];
    const evidence = [];
    for (const id of ids.slice(0, 16)) {
      const projection = await this.ledger.observations(id, this.catalog);
      evidence.push({ ...projection, diagnostics: projection.diagnostics.slice(0, 100), totalIssues: projection.diagnostics.length });
    }
    this.show('Catalog record and effective evidence', { entity, evidence, diagnostics: this.catalog.problemsFor(entity.id) });
  }
  private async importPath(value: string): Promise<void> {
    const path = safeFixturePath(value);
    const io = this.ledger.io;
    const stat = await io.stat(path);
    if (!stat || stat.size > LIMITS.bundleBytes) throw new Error('Fixture is missing or exceeds 2 MiB');
    const text = await io.read(path);
    if (bytes(text) > LIMITS.bundleBytes) throw new Error('Fixture exceeds 2 MiB');
    const result = await this.ledger.importFixture(JSON.parse(text));
    this.show('Fixture import result', result);
  }
  private async exportActive(): Promise<void> {
    const entity = this.activeEntity();
    if (entity.kind !== 'session') throw new Error('Open a session record');
    const fixtures = await this.ledger.exportSession(entity.id);
    const prefix = `${this.settings.learningRoot}/Records/Exports/${newId()}`;
    for (let i = 0; i < fixtures.length; i++) await this.ledger.io.write(`${prefix}-${i + 1}.json`, canonical(fixtures[i]));
    new Notice(`Exported ${fixtures.length} bounded fixture files under Records/Exports.`);
  }
  async changeRoot(value: string): Promise<void> {
    const root = safeRoot(value);
    await this.writeSettings(async current => { await this.stopProviderTasks(); return { ...current, learningRoot: root }; });
    if (this.running) new Notice('Learning folder saved. Disable and enable the plugin to use it. Existing records remain at their original path.');
  }
}

const SETTINGS_FEEDBACK = {
  learning: ['Saving learning rules…', 'Learning rules saved. Progress uses them on its next calculation.', 'settings'],
  root: ['Saving learning folder…', 'Learning folder saved. Reload the plugin to use it.', 'settings'],
  provider: ['Saving tutor choice…', 'Tutor choice saved.', 'settings'],
  load: ['Loading saved sign-ins…', 'Saved sign-ins loaded.', 'subscription'],
  disconnect: ['Disconnecting…', 'Disconnected. Saved sign-ins were kept.', 'subscription'],
  select: ['Selecting saved sign-in…', 'Saved sign-in selected.', 'subscription'],
  sign_in: ['Signing in… Complete the browser sign-in, or use Disconnect to cancel.', 'Signed in. Model list loaded.', 'subscription'],
  connect: ['Connecting…', 'Connected. Model list loaded.', 'subscription'],
  refresh_models: ['Refreshing models…', 'Model list refreshed. Check the selected model, then confirm credit use is off.', 'subscription'],
  sign_out: ['Signing out…', 'Sign-out finished. See Session for the saved status.', 'subscription'],
  model: ['Selecting model…', 'Model selected.', 'subscription'],
  renew: ['Renewing sign-in…', 'Sign-in renewed. Model list loaded.', 'subscription'],
  review_included: ['Saving usage confirmation…', 'Usage confirmation saved for this sign-in.', 'subscription'],
  legacy_save: ['Saving Codex location…', 'Codex location saved.', 'settings'],
  legacy_check: ['Checking Codex installation…', 'Installation check finished.', 'legacy'],
  legacy_connect: ['Connecting Codex…', 'Codex connected.', 'legacy'],
  legacy_sign_in: ['Signing in to Codex…', 'Codex sign-in finished.', 'legacy'],
  legacy_disconnect: ['Disconnecting providers…', 'Providers disconnected.', 'legacy'],
  legacy_model: ['Saving Codex model…', 'Codex model saved.', 'settings'],
  include: ['Saving selected context…', 'Selected context saved.', 'settings'],
  clear: ['Clearing selected context…', 'Selected context cleared.', 'settings'],
} as const;
type SettingsAction = keyof typeof SETTINGS_FEEDBACK;

class FoundationSettings extends PluginSettingTab {
  private body: HTMLElement | undefined;
  private statusEl: HTMLElement | undefined;
  private message = 'Ready.';
  private disposed = false;
  private pending: { action: SettingsAction; controller: AbortController; promise: Promise<void> } | undefined;
  private readonly learning = new LearningSettingsEditor(() => this.plugin.settings.learning,
    () => this.plugin.catalog.entities().filter(entity => entity.kind === 'domain').map(entity => ({ id: entity.id, name: entity.name })),
    (value, saved) => this.run('learning', async () => { await this.plugin.updateLearningSettings(value); saved(); }), () => this.render());
  constructor(app: App, private plugin: FoundationPlugin) { super(app, plugin); }
  hide(): void { this.body = undefined; this.statusEl = undefined; }
  dispose(): void { this.disposed = true; this.pending?.controller.abort(); this.pending = undefined; this.hide(); }
  private canDisconnect(action: 'disconnect' | 'legacy_disconnect'): boolean {
    return this.pending ? this.pending.action !== action && SETTINGS_FEEDBACK[this.pending.action][2] === SETTINGS_FEEDBACK[action][2] :
      this.plugin.subscription.status().busy === null || action === 'disconnect';
  }
  private run(action: SettingsAction, operation: (signal: AbortSignal) => Promise<void>): void {
    const disconnect = action === 'disconnect' || action === 'legacy_disconnect';
    if (this.disposed || ((this.pending || this.plugin.subscription.status().busy !== null) && !(disconnect && this.canDisconnect(action)))) return;
    const previous = disconnect ? this.pending : undefined; previous?.controller.abort();
    const active = { action, controller: new AbortController(), promise: Promise.resolve() };
    this.pending = active; this.message = SETTINGS_FEEDBACK[action][0]; this.render();
    active.promise = Promise.resolve().then(async () => {
      try { assertAuthActive(active.controller.signal); await operation(active.controller.signal); }
      finally { await previous?.promise; }
    }).then(() => {
      if (this.pending === active) this.message = SETTINGS_FEEDBACK[action][1];
    }, error => {
      if (this.pending !== active) return;
      if (action === 'learning') { this.message = 'Learning rules could not be saved. Previous rules are still active; your edits are kept here.'; return; }
      const code = subscriptionFailureCode(error);
      this.message = code === 'oauth_cancelled' ? 'Action cancelled.' : `Action failed (${code}).`;
    }).finally(() => {
      if (this.pending === active) { this.pending = undefined; this.render(); }
    });
  }
  display(): void {
    if (this.disposed) return;
    this.containerEl.empty();
    this.containerEl.createEl('h2', { text: this.plugin.manifest.name });
    this.statusEl = this.containerEl.createEl('p', { attr: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } });
    this.statusEl.style.cssText = 'position: sticky; top: 0; z-index: 1; background: var(--background-primary); padding: 8px 0;';
    this.body = this.containerEl.createEl('div', { attr: { class: 'tutor-settings' } }); this.render();
  }
  private render(): void {
    if (this.disposed || !this.body || !this.statusEl) return;
    const container = this.body, subscription = this.plugin.subscription.status();
    const busy = !!this.pending || subscription.busy !== null;
    this.statusEl.setText(this.message); container.setAttribute('aria-busy', String(busy)); container.empty();
    const run = (action: SettingsAction, operation: (signal: AbortSignal) => Promise<void>) => this.run(action, operation);
    let value = this.plugin.settings.learningRoot;
    new Setting(container).setName('Learning folder').setDesc('Visible vault-relative folder. Reload after saving; this does not move records.')
      .addText(text => text.setValue(value).setDisabled(busy).onChange(next => { value = next; }))
      .addButton(button => button.setButtonText('Save').setDisabled(busy).onClick(() => run('root', () => this.plugin.changeRoot(value))));
    this.learning.render(container, busy);
    new Setting(container).setName('Tutor').setDesc('New lessons and study-area planning use this choice. Saved lessons keep their original provider.')
      .addDropdown(dropdown => dropdown.addOption('mock', 'Mock').addOption('subscription', 'ChatGPT')
        .addOption('codex', 'Legacy Codex (blocked)').setValue(this.plugin.settings.provider).setDisabled(busy)
        .onChange(provider => run('provider', () => this.plugin.updateProviderSettings({ provider: provider as Settings['provider'] }))));
    const selected = subscription.registrations.find(row => row.id === subscription.selected);
    container.createEl('p', { text: this.plugin.liveCheckStatus() });
    const connection = subscription.connected ? `Connected${subscription.modelReadiness === 'refresh_required' ? ' · model list expired' : ''}` : 'Disconnected';
    new Setting(container).setName('ChatGPT').setDesc(`${subscription.busy ?? connection}${subscription.error ? ` · ${subscription.error}` : ''}${subscription.connected && selected ? ` · ${selected.label}` : ''}`)
      .addButton(button => button.setButtonText('Load saved sign-ins').setDisabled(busy).onClick(() => run('load', signal => this.plugin.subscriptionControl('load', '', signal))))
      .addButton(button => button.setButtonText('Disconnect').setDisabled(!this.canDisconnect('disconnect')).onClick(() => run('disconnect', () => this.plugin.subscriptionControl('disconnect'))));
    new Setting(container).setName('Sign-in').setDesc('Choose a saved sign-in, or New sign-in for another account or workspace. Selection clears on reload; account details stay local.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'New sign-in');
        subscription.registrations.forEach(row => dropdown.addOption(row.id, `${row.label} · ${row.status}`));
        dropdown.setValue(subscription.selected).setDisabled(busy).onChange(value => run('select', signal => this.plugin.subscriptionControl('select', value, signal)));
      })
      .addButton(button => button.setButtonText('Sign in').setDisabled(busy).onClick(() => run('sign_in', signal => this.plugin.subscriptionControl('sign_in', '', signal))))
      .addButton(button => button.setButtonText('Connect').setDisabled(busy || !subscription.selected).onClick(() => run('connect', signal => this.plugin.subscriptionControl('connect', '', signal))))
      .addButton(button => button.setButtonText('Sign out').setDisabled(busy || !subscription.selected).onClick(() => run('sign_out', signal => this.plugin.subscriptionControl('sign_out', '', signal))));
    new Setting(container).setName('ChatGPT model').setDesc(subscription.modelReadiness === 'refresh_required' ?
      'The model list expired. Refresh models, then confirm credit use is off before sending another answer.' :
      'Choose from this sign-in’s visible models. Refresh keeps your choice if still available and sends no answer.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'Choose model');
        for (const model of subscription.models) dropdown.addOption(model.slug, model.displayName);
        dropdown.setValue(subscription.model).setDisabled(busy || !subscription.connected)
          .onChange(value => run('model', signal => this.plugin.subscriptionControl('model', value, signal)));
      })
      .addButton(button => button.setButtonText('Refresh models').setDisabled(busy || !subscription.selected)
        .onClick(() => run('refresh_models', signal => this.plugin.subscriptionControl('refresh_models', '', signal))));
    const renewal = selected?.refreshDue ? 'Renewal is due.' : selected?.renewAt != null ?
      `Check renewal at or after ${new Date(selected.renewAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' })}. Use Load saved sign-ins to recheck.` :
      'Renewal timing is available for a saved ready sign-in.';
    new Setting(container).setName('Session').setDesc(`${selected?.status ?? 'No saved sign-in selected'}. ${renewal} Sign out clears this app’s selected tokens. Disconnect keeps them.`)
      .addButton(button => button.setButtonText('Renew if due').setDisabled(busy || !selected?.refreshDue).onClick(() => run('renew', signal => this.plugin.subscriptionControl('renew', '', signal))));
    container.createEl('p', { text: 'Remaining allowance is unavailable here. Personal included-only use depends on app credit use staying off in ChatGPT Settings → Usage. No credit setting is changed by this plugin.' });
    new Setting(container).setName('Included usage').setDesc(subscription.includedUseReviewed ?
      'Personal credit-use-off configuration confirmed for this selected sign-in. This review clears on Disconnect, authentication or model changes. Each request still requires its explicit action and validation.' :
      'For the selected personal ChatGPT sign-in, confirm that apps cannot use credits after included usage runs out. This does not change the ChatGPT setting or send an answer.')
      .addButton(button => button.setButtonText('Confirm credit use is off').setDisabled(busy || !subscription.connected || !subscription.model)
        .onClick(() => run('review_included', signal => this.plugin.subscriptionControl('review_included', '', signal))));
    if (this.plugin.settings.provider === 'codex') {
      const status = this.plugin.gpt.status();
      let codexEntry = this.plugin.settings.codexEntry;
      new Setting(container).setName('Codex').setDesc('Absolute path to the official 0.162.1 package bin/codex.js on this machine. Check runs version and schema utilities only. Save locally in this disposable vault; do not sync settings.')
        .addText(text => text.setValue(codexEntry).setDisabled(busy).onChange(value => { codexEntry = value; }))
        .addButton(button => button.setButtonText('Save').setDisabled(busy).onClick(() => run('legacy_save', () => this.plugin.updateProviderSettings({ codexEntry }))))
        .addButton(button => button.setButtonText('Check').setDisabled(busy).onClick(() => run('legacy_check', signal => this.plugin.checkProviderInstallation(signal))));
      container.createEl('p', { text: liveBlocker() });
      container.createEl('p', { text: connectionBlocker() });
      new Setting(container).setName('ChatGPT').setDesc(`Connection: ${status.connection}. Authentication: ${status.authentication}. Plan: ${status.plan}. Included usage: ${status.ordinaryUsageAllowed === null ? 'unavailable' : status.ordinaryUsageAllowed ? 'allowed' : 'unavailable'}.`)
        .addButton(button => button.setButtonText('Connect').setDisabled(busy).onClick(() => run('legacy_connect', signal => this.plugin.providerControl('connect', signal))))
        .addButton(button => button.setButtonText('Sign in').setDisabled(busy || status.connection !== 'signed_out').onClick(() => run('legacy_sign_in', signal => this.plugin.providerControl('sign_in', signal))))
        .addButton(button => button.setButtonText('Disconnect').setDisabled(!this.canDisconnect('legacy_disconnect')).onClick(() => run('legacy_disconnect', () => this.plugin.providerControl('disconnect'))));
      new Setting(container).setName('Model').setDesc('Choose from the connected account catalog. No automatic model or billing fallback.')
        .addDropdown(dropdown => {
          dropdown.addOption('', 'Connect to select');
          for (const model of status.models) dropdown.addOption(model, model);
          dropdown.setValue(status.model).setDisabled(busy).onChange(modelId => run('legacy_model', () => this.plugin.updateProviderSettings({ modelId })));
        });
      container.createEl('p', { text: `Reported usage: ${status.usage.primaryPercent === null ? 'primary unavailable' : `primary ${status.usage.primaryPercent}%`}; ${status.usage.secondaryPercent === null ? 'secondary unavailable' : `secondary ${status.usage.secondaryPercent}%`}. Reset times, when supplied, are available in Inspect GPT readiness. Percentages never grant permission to send.` });
    }
    let definitionId = '';
    new Setting(container).setName('Context').setDesc('Optional definitions for new GPT lessons. Only selected IDs are included; at most four.')
      .addDropdown(dropdown => {
        dropdown.addOption('', 'Choose definition');
        for (const entity of this.plugin.catalog.entities().filter(e => ['domain', 'goal', 'competency'].includes(e.kind)).slice(0, 50))
          if ('name' in entity) dropdown.addOption(entity.id, entity.name);
        dropdown.setDisabled(busy).onChange(id => { definitionId = id; });
      })
      .addButton(button => button.setButtonText('Include').setDisabled(busy).onClick(() => {
        if (!definitionId) { this.message = 'Choose a definition first.'; this.render(); return; }
        run('include', () => this.plugin.updateProviderSettings({ contextSelection: { ...this.plugin.settings.contextSelection,
          definitionIds: [...new Set([...this.plugin.settings.contextSelection.definitionIds, definitionId])] } }));
      }));
    const selection = this.plugin.settings.contextSelection;
    new Setting(container).setName('Selected context').setDesc(`${selection.definitionIds.length} definitions; ${selection.excerpts.length} excerpts. Select source text and run “Include selected source excerpt” to add up to two excerpts. Preview is local; saved requests remain inspectable.`)
      .addButton(button => button.setButtonText('Clear').setDisabled(busy).onClick(() => run('clear', () => this.plugin.updateProviderSettings({ contextSelection: { definitionIds: [], excerpts: [] } }))));
  }
}
