import { ProviderFailure } from './codex-rpc';

export function cleanupFailure(error: unknown): error is ProviderFailure {
  return error instanceof ProviderFailure && /cleanup_failed$/.test(error.code);
}

/** One owned startup/check at a time. Cancellation waits for the operation's
 * cleanup; an unconfirmed cleanup blocks reuse until the owner is recreated. */
export class OwnedOperation {
  private active: { controller: AbortController; promise: Promise<unknown> } | undefined;
  private failure: ProviderFailure | undefined;
  constructor(private busyCode = 'operation_in_progress') {}
  get running(): boolean { return this.active !== undefined; }
  async run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
    if (this.failure) throw this.failure;
    if (this.active) throw new ProviderFailure(this.busyCode);
    const controller = new AbortController();
    const promise = Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new ProviderFailure('cancelled');
      return operation(controller.signal);
    });
    const active = this.active = { controller, promise };
    try { return await promise; }
    catch (error) { if (cleanupFailure(error)) this.failure = error; throw error; }
    finally { if (this.active === active) this.active = undefined; }
  }
  async cancel(): Promise<void> {
    const active = this.active; active?.controller.abort();
    try { await active?.promise; }
    catch (error) { if (cleanupFailure(error)) { this.failure = error; throw error; } }
    if (this.failure) throw this.failure;
  }
}
