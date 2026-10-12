import { bytes, hash, newId } from '../../src/core/canonical';
import { CatalogIndex, createNote } from '../../src/core/catalog';
import type { NoteIO } from '../../src/core/catalog';
import type { FileStat, RecordIO } from '../../src/storage/io';
import { EvidenceLedger } from '../../src/storage/ledger';
import { exampleFixture, examples, exampleSession, seedId } from '../../src/domain-packs/examples';

export class MemoryIO implements RecordIO, NoteIO {
  readonly files = new Map<string, string>();
  readonly reads: string[] = [];
  readonly writes: string[] = [];
  revision = 0;
  failure: ((op: string, path: string, text: string) => boolean) | undefined;
  async read(path: string): Promise<string> {
    this.reads.push(path); const text = this.files.get(path);
    if (text === undefined) throw new Error('ENOENT'); return text;
  }
  async write(path: string, text: string): Promise<void> {
    this.writes.push(path);
    if (this.failure?.('write', path, text)) throw new Error('Injected crash');
    this.files.set(path, text); this.revision++;
  }
  async append(path: string, text: string): Promise<void> {
    if (this.failure?.('append', path, text)) throw new Error('Injected crash');
    this.files.set(path, (this.files.get(path) ?? '') + text); this.revision++;
  }
  async stat(path: string): Promise<FileStat | undefined> {
    const text = this.files.get(path); return text === undefined ? undefined : { size: bytes(text), mtime: this.revision };
  }
  async list(folder?: string): Promise<string[]> {
    return [...this.files.keys()].filter(p => folder ? p.startsWith(`${folder}/`) : p.endsWith('.md'));
  }
  async mkdir(): Promise<void> { /* In-memory directories are implicit. */ }
  async remove(path: string): Promise<void> { this.files.delete(path); this.revision++; }
  async create(path: string, text: string): Promise<void> {
    if (this.files.has(path)) throw new Error('EEXIST'); await this.write(path, text);
  }
  async process(path: string, mutate: (text: string) => string): Promise<void> { await this.write(path, mutate(await this.read(path))); }
}
export async function setup(pack = 'statistics') {
  const io = new MemoryIO(), catalog = new CatalogIndex();
  for (const note of examples()) io.files.set(`Learning/${note.entity.kind}/${note.entity.id}.md`, createNote(note.entity, note.body));
  const session = exampleSession(pack);
  const sessionPath = `Learning/Sessions/${session.id}.md`;
  io.files.set(sessionPath, createNote(session, '# Session\n\nUser body\n'));
  await catalog.rebuild(io);
  const writer = newId(), owner = hash('installation');
  const ledger = new EvidenceLedger(io, 'Learning', writer, owner);
  await ledger.initialize();
  const fixture = exampleFixture(pack, session, writer);
  return { io, catalog, session, sessionPath, writer, owner, ledger, fixture,
    competencyId: seedId(`${pack}:competency`) };
}
