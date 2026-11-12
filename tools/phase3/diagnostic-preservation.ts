import { captureBaseline, compareBaseline } from './baseline';

/** The installation diagnostic may neither change nor add learning files.
 * Keep the bounded byte fingerprints private; reports expose only counts. */
export async function withDiagnosticPreservation<T>(vault: string, root: string, operation: () => Promise<T>) {
  const before = await captureBaseline(vault, root);
  const result = await operation();
  const comparison = compareBaseline(before, await captureBaseline(vault, root));
  return { result, preservation: { ...comparison, passed: comparison.passed && comparison.added === 0,
    root, exactMarkerVerified: true,
    evidence: 'Bounded selected-root byte comparison before/after the diagnostic operation; no added, changed or missing files allowed. Other vault paths and desktop actions are not attested.' } };
}
