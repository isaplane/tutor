import type { RecordIO } from '../storage/io';
export const VAULT_MARKER = '.tutor-phase0-test-vault';
export const VAULT_MARKER_TEXT = 'Disposable Adaptive Learning Phase 0 vault\n';
export async function requireDisposable(io: Pick<RecordIO, 'read'>): Promise<void> {
  if (await io.read(VAULT_MARKER).catch(() => '') !== VAULT_MARKER_TEXT)
    throw new Error('Phase 1 development commands require the marked disposable test vault');
}
