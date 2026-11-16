import { SubscriptionLessonFailure } from '../core/subscription-lesson';
import type { SubscriptionLessonProvider } from '../core/subscription-lesson';
import { validateSubscriptionRequest } from '../core/subscription-request';
import type { PreparedSubscriptionRequest } from '../core/subscription-request';
import { SUBSCRIPTION_RESPONSES_ENDPOINT } from './subscription-responses';
import type { SubscriptionInferencePolicy } from './subscription-responses';
import { validateAssessmentRequest } from '../core/assessment-request';
import type { AssessmentProvider } from '../core/assessment-provider';
import type { AssessmentCheckpoint } from '../core/assessment-checkpoint';
import { validatePlanningRequest } from '../core/planning-request';
import type { PlanningProvider } from '../core/planning-provider';
import type { PlanningCheckpoint } from '../core/planning-checkpoint';

export interface NativeSubscriptionSelection { registration: string; model: string; ready: boolean; reviewed: boolean }
function refuse(code: string): never { throw new SubscriptionLessonFailure(code); }

/** Native explicit-submit admission after the scoped Windows acceptance.
 * No persisted enable flag, credentials, automatic start, retry or provider switch.
 * The caller verifies the exact marked vault and durable checkpoint before HTTP;
 * SubscriptionLessons/Sessions retain catalog, binding, revision and lease checks. */
export class NativeSubscriptionAdmission implements SubscriptionInferencePolicy {
  #generation = 0;
  #owner: AbortController | undefined;
  #pending: { body: string; used: boolean; durable: boolean; active: () => void } | undefined;
  constructor(private selection: () => NativeSubscriptionSelection,
    private nativeWindows: () => boolean = () => process.platform === 'win32' && !!process.versions.electron) {}
  assertReady(): void {
    const selected = this.selection();
    if (!this.nativeWindows() || !selected.ready || !selected.reviewed || !selected.registration || !selected.model)
      refuse('subscription_native_selection_required');
  }
  close(): void { this.#generation++; this.#owner?.abort(); }
  fetch(fetcher: typeof fetch): typeof fetch {
    return async (url, init) => {
      this.assertReady();
      const pending = this.#pending;
      if (!pending || pending.used || !pending.durable || url !== SUBSCRIPTION_RESPONSES_ENDPOINT ||
        init?.method !== 'POST' || init.body !== pending.body || !init.signal || init.signal.aborted)
        refuse('subscription_native_request_refused');
      pending.active(); pending.used = true;
      return fetcher(url, init);
    };
  }
  wrap(provider: SubscriptionLessonProvider,
    checkpoint: (id: string, request: PreparedSubscriptionRequest) => Promise<void>): SubscriptionLessonProvider {
    return {
      identity: id => { this.assertReady(); return provider.identity(id); },
      open: (id, identity, signal) => {
        this.assertReady();
        if (this.#owner) refuse('subscription_request_in_progress');
        const controller = new AbortController(), generation = this.#generation, selected = { ...this.selection() };
        const abort = () => controller.abort();
        signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort();
        this.#owner = controller;
        const release = () => {
          controller.abort(); signal.removeEventListener('abort', abort);
          if (this.#owner === controller) this.#owner = undefined;
        };
        const active = () => {
          if (controller.signal.aborted || generation !== this.#generation) refuse('subscription_cancelled');
          this.assertReady(); const current = this.selection();
          if (current.registration !== selected.registration || current.model !== selected.model)
            refuse('subscription_lesson_binding_refused');
        };
        let run: ReturnType<SubscriptionLessonProvider['open']>;
        try { active(); run = provider.open(id, identity, controller.signal); }
        catch (error) { release(); throw error; }
        let responded = false;
        const assertActive = () => { active(); run.assertActive(); };
        return { signal: run.signal, assertActive, close: () => { try { run.close(); } finally { release(); } },
          respond: async (supplied, onDelta) => {
            assertActive();
            if (responded || this.#pending) refuse('subscription_native_request_refused');
            responded = true;
            const request = validateSubscriptionRequest(supplied);
            if (request.model !== selected.model) refuse('subscription_lesson_binding_refused');
            const pending = { body: request.body, used: false, durable: false, active: assertActive };
            this.#pending = pending;
            try {
              await checkpoint(id, request); assertActive(); pending.durable = true;
              const result = await run.respond(request, onDelta); assertActive(); return result;
            } finally { if (this.#pending === pending) this.#pending = undefined; }
          } };
      },
    };
  }
  /** Shares the teaching owner/one-body gate, but requires a separate assessment
   * provider, exact request validator and durable checkpoint. No automatic enable. */
  wrapAssessment(provider: AssessmentProvider, checkpoint: AssessmentCheckpoint): AssessmentProvider {
    return { identity: id => { this.assertReady(); return provider.identity(id); },
      open: (operationId, identity, signal) => {
        this.assertReady(); if (this.#owner) refuse('subscription_request_in_progress');
        const controller = new AbortController(), generation = this.#generation, selected = { ...this.selection() };
        const abort = () => controller.abort(); signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort();
        this.#owner = controller;
        const release = () => { controller.abort(); signal.removeEventListener('abort', abort);
          if (this.#owner === controller) this.#owner = undefined; };
        const active = () => {
          if (controller.signal.aborted || generation !== this.#generation) refuse('subscription_cancelled');
          this.assertReady(); const current = this.selection();
          if (current.registration !== selected.registration || current.model !== selected.model) refuse('subscription_lesson_binding_refused');
        };
        let run: ReturnType<AssessmentProvider['open']>;
        try { active(); run = provider.open(operationId, identity, controller.signal); } catch (error) { release(); throw error; }
        const assertActive = () => { active(); run.assertActive(); }; let responded = false;
        return { signal: run.signal, assertActive, close: () => { try { run.close(); } finally { release(); } },
          respond: async (supplied, snapshot, target, onDelta) => {
            assertActive(); if (responded || this.#pending) refuse('subscription_native_request_refused'); responded = true;
            const request = validateAssessmentRequest(supplied, snapshot, target);
            if (request.model !== selected.model || identity.origin !== 'native') refuse('subscription_lesson_binding_refused');
            const pending = { body: request.body, used: false, durable: false, active: assertActive }; this.#pending = pending;
            try {
              await checkpoint(operationId, identity, request, snapshot, target); assertActive(); pending.durable = true;
              const result = await run.respond(request, snapshot, target, onDelta); assertActive(); return result;
            } finally { if (this.#pending === pending) this.#pending = undefined; }
          } };
      } };
  }
  /** Planning has its own request and durable checkpoint; it shares only the
   * one-operation owner and exact pending HTTP body with the older purposes. */
  wrapPlanning(provider: PlanningProvider, checkpoint: PlanningCheckpoint): PlanningProvider {
    return { identity: id => { this.assertReady(); return provider.identity(id); }, open: (operationId, identity, signal) => {
      this.assertReady(); if (this.#owner) refuse('subscription_request_in_progress');
      const controller = new AbortController(), generation = this.#generation, selected = { ...this.selection() };
      const abort = () => controller.abort(); signal.addEventListener('abort', abort, { once: true }); if (signal.aborted) abort();
      this.#owner = controller;
      const release = () => { controller.abort(); signal.removeEventListener('abort', abort); if (this.#owner === controller) this.#owner = undefined; };
      const active = () => {
        if (controller.signal.aborted || generation !== this.#generation) refuse('subscription_cancelled');
        this.assertReady(); const current = this.selection();
        if (current.registration !== selected.registration || current.model !== selected.model) refuse('subscription_lesson_binding_refused');
      };
      let run: ReturnType<PlanningProvider['open']>;
      try { active(); run = provider.open(operationId, identity, controller.signal); } catch (error) { release(); throw error; }
      const assertActive = () => { active(); run.assertActive(); }; let responded = false;
      return { signal: run.signal, assertActive, close: () => { try { run.close(); } finally { release(); } },
        respond: async (supplied, context, onDelta) => {
          assertActive(); if (responded || this.#pending) refuse('subscription_native_request_refused'); responded = true;
          const request = validatePlanningRequest(supplied, context);
          if (request.model !== selected.model || identity.origin !== 'native') refuse('subscription_lesson_binding_refused');
          const pending = { body: request.body, used: false, durable: false, active: assertActive }; this.#pending = pending;
          try {
            await checkpoint(operationId, identity, request, context); assertActive(); pending.durable = true;
            const result = await run.respond(request, context, onDelta); assertActive(); return result;
          } finally { if (this.#pending === pending) this.#pending = undefined; }
        } };
    } };
  }
}
