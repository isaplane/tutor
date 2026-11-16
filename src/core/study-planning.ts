import { bytes, canonical, hash, newId, textHash } from './canonical';
import { idSchema, hashSchema, timestampSchema } from './schemas';
import { planningContextSchema } from './planning-context';
import type { PlanningContext, PlanningContextBuilder } from './planning-context';
import { PLANNING_ATTEMPT_LIMITS, planningAttemptSchema, planningIdentitySchema, proposalFromPlanningAttempt } from './planning-attempt';
import type { LoadedPlanningAttempt, PlanningAttempt } from './planning-attempt';
import { preparePlanningRequest } from './planning-request';
import { normalizePlanningOutput, parsePlanningOutput, PLANNING_OUTPUT_BYTES } from './planning-output';
import { BLOCKED_PLANNING_PROVIDER } from './planning-provider';
import type { PlanningProvider, PlanningRun } from './planning-provider';
import { takePlanningCompletion } from '../providers/planning-response-stream';
import type { PlanningAttemptStore } from '../storage/planning-attempts';
import type { StudyStore } from '../storage/study';
import type { StudyWorkflow } from './study-workflow';
import type { StudyProposal } from './study-records';
import type { PlanningDiagnostic } from './planning-diagnostic';
import { planningFailureDiagnostic } from '../providers/planning-diagnostic';

export interface PlanningAttemptView { attempt: LoadedPlanningAttempt; proposal: StudyProposal | null;
  published: boolean; delivery: 'not_started' | 'uncertain' | 'completed' }

/** Read-only provenance validation is available without any provider. Learner
 * revisions retain the root's provenance but never claim the model saw new input. */
export async function verifyPlanningProposal(attempts: PlanningAttemptStore, proposals: StudyStore,
  proposal: StudyProposal, current?: (context: PlanningContext) => Promise<void>): Promise<void> {
  const origin = proposal.modelOrigin;
  if (proposal.schemaVersion !== 2 || !origin) throw new Error('study_model_proof_required');
  const loaded = await attempts.load(origin.attemptId), state = loaded?.state;
  if (!state || state.status !== 'validated' || state.request.requestHash !== origin.requestHash ||
      hash(state.completion) !== origin.completionHash) throw new Error('study_model_proof_required');
  const root = proposalFromPlanningAttempt(state);
  if (proposal.id !== root.id || hash(proposal.modelOrigin) !== hash(root.modelOrigin) ||
      (proposal.provenance === 'model' ? hash(proposal) !== hash(root) : hash(await proposals.proposal(root.id, hash(root)) ?? null) !== hash(root)))
    throw new Error('study_model_proof_required');
  if (current) await current(state.context);
}

/** One explicit model request, no approval, execution, assessment or automatic
 * retry. The fresh successful exclusive claim is never reconstructed on reload. */
export class StudyPlanningService {
  private active: { id: string; hash: string; controller: AbortController; task: Promise<PlanningAttemptView> } | undefined;
  private stopped = false;
  constructor(readonly store: PlanningAttemptStore, private workflow: StudyWorkflow, private contexts: PlanningContextBuilder,
    readonly writerId: string, readonly ownerKey: string, private provider: PlanningProvider = BLOCKED_PLANNING_PROVIDER,
    private clock = () => new Date().toISOString()) { idSchema.parse(writerId); hashSchema.parse(ownerKey); }
  cancel(): void { this.active?.controller.abort(); }
  stop(): void { this.stopped = true; this.cancel(); }
  async settled(): Promise<void> { await this.active?.task.catch(() => {}); }
  get busy(): boolean { return !!this.active; }
  start(id: string, supplied: PlanningContext): Promise<PlanningAttemptView> {
    let context: PlanningContext;
    try { idSchema.parse(id); context = planningContextSchema.parse(supplied); } catch { return Promise.reject(new Error('planning_context_refused')); }
    if (this.stopped) return Promise.reject(new Error('planning_service_stopped'));
    const actionHash = hash({ id, context });
    if (this.active) return this.active.id === id && this.active.hash === actionHash ? this.active.task : Promise.reject(new Error('planning_operation_in_progress'));
    const controller = new AbortController(), task = Promise.resolve().then(() => this.execute(id, context, actionHash, controller));
    const active = { id, hash: actionHash, controller, task }; this.active = active;
    void task.finally(() => { if (this.active === active) this.active = undefined; }).catch(() => {});
    return task;
  }
  async inspect(id: string): Promise<PlanningAttemptView | undefined> {
    const history = await this.store.history(id), attempt = history.at(-1);
    if (!attempt) return undefined;
    const proposal = attempt.state.status === 'validated' ? proposalFromPlanningAttempt(attempt.state) : null;
    return { attempt, proposal, published: !!proposal && hash(await this.workflow.store.proposal(proposal.id, hash(proposal)) ?? null) === hash(proposal),
      delivery: proposal ? 'completed' : history.some(entry => entry.state.status === 'dispatching') ? 'uncertain' : 'not_started' };
  }
  async recover(id: string): Promise<PlanningAttemptView> {
    if (this.stopped) throw new Error('planning_service_stopped');
    const view = await this.inspect(id);
    if (!view) throw new Error('planning_attempt_missing');
    const state = view.attempt.state;
    if (state.writerId !== this.writerId || state.ownerKey !== this.ownerKey) throw new Error('planning_owner_mismatch');
    if (view.proposal && !view.published) {
      // A validated but now stale result remains inspectable in its immutable
      // attempt. Explicit recovery must not rebind it to newly changed inputs.
      await this.contexts.assertCurrent(state.context);
      await this.workflow.importModelProposal(view.proposal);
    }
    return (await this.inspect(id))!;
  }
  private now() { return timestampSchema.parse(this.clock()); }
  private async save(loaded: LoadedPlanningAttempt, changes: Partial<PlanningAttempt>, guard: () => void = () => {}) {
    return this.store.append(planningAttemptSchema.parse({ ...loaded.state, ...changes, revision: loaded.state.revision + 1,
      previous: loaded.digest, recordedAt: this.now() }), loaded, guard);
  }
  private async execute(id: string, context: PlanningContext, actionHash: string, controller: AbortController): Promise<PlanningAttemptView> {
    const previous = await this.store.load(id);
    if (previous) {
      if (previous.state.actionHash !== actionHash) throw new Error('planning_action_conflict');
      return this.recover(id);
    }
    let loaded: LoadedPlanningAttempt | undefined, run: PlanningRun | undefined, draft = '', chain = Promise.resolve();
    let accepting = true, detach = () => {}, phase: 'preparation' | 'storage' | 'provider' = 'preparation';
    let stage: PlanningDiagnostic['stage'] = 'checkpoint';
    const active = () => {
      if (this.stopped || controller.signal.aborted || run?.signal.aborted) throw new Error('planning_cancelled');
      run?.assertActive();
    };
    try {
      active(); await this.contexts.assertCurrent(context); active();
      const provider = planningIdentitySchema.parse(this.provider.identity(context.area.id)), operationId = id, createdAt = this.now();
      const request = preparePlanningRequest(provider.modelId, context);
      const state = planningAttemptSchema.parse({ schemaVersion: 1, kind: 'study.planning-attempt', id, operationId, proposalId: newId(),
        writerId: this.writerId, ownerKey: this.ownerKey, actionHash, createdAt, recordedAt: createdAt, revision: 0, previous: null,
        status: 'prepared', provider, context, request, draft: '' });
      run = this.provider.open(operationId, provider, controller.signal); active(); phase = 'storage';
      loaded = await this.store.claim(state, active); active();
      loaded = await this.save(loaded, { status: 'dispatching' }, active); active();
      await this.contexts.assertCurrent(context); active();
      if ((await this.store.load(id))?.digest !== loaded.digest) throw new Error('planning_history_refused');
      const stopped = new Promise<never>((_, reject) => {
        const cancel = () => reject(new Error('planning_cancelled'));
        controller.signal.addEventListener('abort', cancel, { once: true }); run!.signal.addEventListener('abort', cancel, { once: true });
        detach = () => { controller.signal.removeEventListener('abort', cancel); run!.signal.removeEventListener('abort', cancel); };
        if (controller.signal.aborted || run!.signal.aborted) cancel();
      });
      void stopped.catch(() => {}); let persistedBytes = 0; phase = 'provider'; stage = 'provider';
      const token = await Promise.race([run.respond(request, context, (delta, owned) => {
        chain = chain.then(async () => {
          const guard = () => { active(); if (!accepting || owned.aborted) throw new Error('planning_cancelled'); };
          guard();
          if (typeof delta !== 'string' || bytes(draft) + bytes(delta) > PLANNING_OUTPUT_BYTES ||
              bytes(canonical(draft + delta)) > PLANNING_ATTEMPT_LIMITS.serializedDraftBytes) throw new Error('planning_output_bounds');
          draft += delta;
          if (bytes(draft) - persistedBytes >= PLANNING_ATTEMPT_LIMITS.checkpointBytes && loaded!.state.revision < 29) {
            loaded = await this.save(loaded!, { draft }, guard); persistedBytes = bytes(draft);
          }
          guard();
        });
        void chain.catch(() => {}); return chain;
      }), stopped]);
      await chain; active(); accepting = false; stage = 'completion';
      const completed = takePlanningCompletion(token, operationId, request);
      if (completed.text !== draft) throw new Error('planning_completion_refused');
      const completion = { version: 'study.planning-completion.v1' as const, operationId, requestHash: request.requestHash,
        outputHash: textHash(draft), modelId: request.model, responseId: completed.responseId, completedAt: this.now() };
      const allocation: string[] = [];
      stage = 'normalization';
      const normalized = normalizePlanningOutput(parsePlanningOutput(draft, context), context, completion.completedAt, () => {
        const id = newId(); allocation.push(id); return id;
      });
      stage = 'context'; await this.contexts.assertCurrent(context); active(); stage = 'graph';
      const input = await this.workflow.planningInput(context.area.id,
        normalized.kind === 'outline' ? normalized.content : context.approved!.outline, normalized.kind === 'lesson');
      if (hash(input.area) !== hash(context.area) || input.areaTextHash !== context.areaTextHash ||
          hash(input.sources) !== hash(context.sources) || input.settingsHash !== hash(context.preferences)) throw new Error('planning_context_stale');
      active(); phase = 'storage'; stage = 'validation_storage'; let committed = false;
      loaded = await this.save(loaded, { status: 'validated', draft, completion, allocation, graphHash: input.graphHash }, () => {
        if (!committed) { active(); committed = true; }
      });
      await this.workflow.importModelProposal(proposalFromPlanningAttempt(loaded.state));
      return (await this.inspect(id))!;
    } catch (error) {
      accepting = false; await chain.catch(() => {});
      if (!loaded) throw new Error(phase === 'preparation' ? 'planning_preparation_refused' : 'planning_storage_failed');
      const current = await this.store.load(id);
      if (!current || current.state.operationId !== loaded.state.operationId) throw new Error('planning_storage_failed');
      if (current.state.status === 'validated') return (await this.inspect(id))!;
      if (!['failed', 'cancelled'].includes(current.state.status)) {
        const cancelled = this.stopped || controller.signal.aborted || run?.signal.aborted;
        const known = ['planning_output_refused', 'planning_context_stale', 'planning_completion_refused', 'planning_output_bounds'] as const;
        const message = error instanceof Error ? error.message : '';
        const failure = cancelled ? 'planning_cancelled' : known.find(code => code === message) ??
          (phase === 'storage' ? 'planning_storage_failed' : 'planning_provider_failed');
        await this.save(current, { status: cancelled ? 'cancelled' : 'failed', draft, failure,
          diagnostic: planningFailureDiagnostic(error, stage) });
      }
      return (await this.inspect(id))!;
    } finally { accepting = false; detach(); run?.close(); }
  }
}
