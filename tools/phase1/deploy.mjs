import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { markedVault, guardDestination } from './disposable.mjs';

const target = await markedVault(process.argv[2] ?? '/workspace/tutor-dev-vault-phase0');
const manifest = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
if (manifest.id !== 'adaptive-learning-foundation' || manifest.isDesktopOnly !== true) throw new Error('Unexpected build manifest');
const plugins = join(target, '.obsidian', 'plugins');
const destination = join(plugins, manifest.id);
await guardDestination(target, join(destination, 'main.js'));
await guardDestination(target, join(destination, 'manifest.json'));
await guardDestination(target, join(destination, 'styles.css'));
await mkdir(destination, { recursive: true });
await copyFile('dist/main.js', join(destination, 'main.js'));
await copyFile('dist/manifest.json', join(destination, 'manifest.json'));
await copyFile('dist/styles.css', join(destination, 'styles.css'));
console.log(`Deployed ${manifest.version} to marked disposable vault: ${target}. Enable it manually in Obsidian.`);
