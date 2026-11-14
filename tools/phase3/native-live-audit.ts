import { CatalogIndex } from '../../src/core/catalog';
import { auditLiveLesson } from '../../src/core/subscription-live-audit';
import { hash, newId } from '../../src/core/canonical';
import { EvidenceLedger } from '../../src/storage/ledger';
import { LessonStore } from '../../src/storage/lessons';
import { NodeIO } from '../../tests/support/node-io';
import { readOnlyRecords } from '../phase1/acceptance-run';

/** No credential/network API; the pre-captured selected-root bounds and NodeIO
 * symlink guards apply. All authoritative writes are refused. */
export async function auditSavedLiveLesson(vault: string, root: string, id: string, cancellationOnly = false) {
  const io = new NodeIO(vault, root), records = readOnlyRecords(io, root), index = new CatalogIndex();
  const refuse = async (): Promise<never> => { throw new Error('live_audit_write_refused'); };
  await index.rebuild({ read: path => io.read(path), create: refuse, process: refuse,
    list: async () => (await io.list(root)).filter(path => path.endsWith('.md') && !path.startsWith(`${root}/Records/`)) });
  const path = index.path(id);
  if (!path || index.resolve(id)?.kind !== 'session') throw new Error('live_lesson_missing_or_conflicting');
  const ledger = new EvidenceLedger(records, root, newId(), hash('native-live-read-only-audit'));
  await ledger.rebuild();
  if (ledger.diagnostics().length) throw new Error('live_evidence_conflicting');
  return auditLiveLesson(new LessonStore(records, root), ledger, id, await io.read(path), cancellationOnly);
}
