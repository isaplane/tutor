/** Feature-introduction floors, independent of development phase numbering. */
export function runtimeAtLeast(version: string, minimum: readonly [number, number, number]): boolean {
  if (!/^\d+\.\d+\.\d+$/.test(version)) return false;
  const parts = version.split('.').map(Number);
  if (parts.some(value => !Number.isSafeInteger(value))) return false;
  for (let i = 0; i < 3; i++) {
    if (parts[i]! > minimum[i]!) return true;
    if (parts[i]! < minimum[i]!) return false;
  }
  return true;
}
