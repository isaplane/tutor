import { NodeIO } from '../../tests/support/node-io';
import { CatalogIndex, CatalogRepository } from '../../src/core/catalog';
import { examples, exampleFixture, exampleSession, seedId } from '../../src/domain-packs/examples';
import { canonical } from '../../src/core/canonical';
import { safeRoot } from '../../src/storage/io';

export async function writeExamples(vault: string, value: string) {
  const root = safeRoot(value), io = new NodeIO(vault, root), index = new CatalogIndex();
  // This helper lists all catalog notes under the configured root, including renamed definitions.
  io.list = async (folder?: string) => {
    const adapter = new NodeIO(vault, root);
    await adapter.mkdir(root);
    const paths = await adapter.list(folder ?? root);
    return folder ? paths : paths.filter(p => p.endsWith('.md') && !p.includes('/Records/'));
  };
  await index.rebuild(io);
  const repo = new CatalogRepository(io, index, root);
  for (const example of examples()) if (!index.entities().some(e => e.id === example.entity.id)) await repo.create(example.entity, example.body);
  for (const pack of ['generic', 'statistics', 'language']) {
    const session = { ...exampleSession(pack, '2026-10-11T00:00:00.000Z'), id: seedId(`${pack}:fixture-session`), name: `${pack} synthetic storage fixture` };
    if (!index.entities().some(e => e.id === session.id)) await repo.create(session, '# Synthetic fixture session\n\nStorage checks only. No automatic assessment occurred.\n');
    const fixture = exampleFixture(pack, session, seedId('fixture-writer'));
    const path = `${root}/Fixtures/${pack}.json`, text = canonical(fixture);
    if (await io.stat(path)) {
      if (await io.read(path) !== text) throw new Error(`Existing fixture differs; preserved ${path}`);
    } else await io.create(path, text);
  }
  return `Prepared definitions, fixture session notes and three validated fixture JSON files under ${root}. No evidence imported.`;
}
