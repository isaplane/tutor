export interface FileStat { size: number; mtime: number }
/** Paths are vault-relative. Implementations never resolve arbitrary user filesystem paths. */
export interface RecordIO {
  read(path: string): Promise<string>;
  write(path: string, text: string): Promise<void>;
  append(path: string, text: string): Promise<void>;
  stat(path: string): Promise<FileStat | undefined>;
  list(folder: string): Promise<string[]>;
  mkdir(folder: string): Promise<void>;
  remove(path: string): Promise<void>;
}
export function safeRoot(value: string): string {
  if (!value || value.length > 120 || /[\\:\x00-\x1f<>"|?*]/.test(value) || value.startsWith('/') || value.endsWith('/') ||
      value.split('/').some(p => !p || p === '.' || p === '..' || p.startsWith('.') || /[. ]$/.test(p) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)))
    throw new Error('Use a visible Windows-safe vault-relative learning folder');
  return value;
}
export function safeFixturePath(value: string): string {
  safeRoot(value);
  if (!value.endsWith('.json')) throw new Error('Choose a visible vault-relative .json fixture');
  return value;
}
