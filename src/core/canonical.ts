import { createHash, randomUUID } from 'node:crypto';

/** Stable JSON encoding: object order never decides identity or replay order. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj).sort().filter(k => obj[k] !== undefined)
      .map(k => `${JSON.stringify(k)}:${canonical(obj[k])}`).join(',')}}`;
  }
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error('Value is not JSON');
  return encoded;
}

export const hash = (value: unknown): string => textHash(canonical(value));
export const textHash = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex');
export const newId = (): string => randomUUID();
export const bytes = (text: string): number => Buffer.byteLength(text, 'utf8');
