import { build } from 'esbuild';
import { mkdir, lstat, realpath, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline/promises';
import { randomUUID } from 'node:crypto';
import { markedVault } from '../phase1/disposable.mjs';

async function main() {
  if (!process.argv[2] || process.argv.length > 4) throw new Error('oauth_check_arguments_required');
  const vault = await markedVault(process.argv[2]), output = resolve('work'), rel = relative(vault, output);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new Error('oauth_output_in_vault_refused');
  await mkdir(output, { recursive: true });
  if ((await lstat(output)).isSymbolicLink() || await realpath(output) !== output) throw new Error('oauth_output_alias_refused');
  const id = randomUUID(), bundle = resolve(output, `phase3-oauth-${id}.cjs`);
  await build({ entryPoints: ['tools/phase3/oauth-check.ts'], outfile: bundle, bundle: true,
    platform: 'node', format: 'cjs', target: 'node24', logLevel: 'silent' });
  const { checkSubscriptionConsent } = createRequire(import.meta.url)(bundle);
  const controller = new AbortController(), stop = () => controller.abort();
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  let report;
  try {
    report = { ...await checkSubscriptionConsent(vault, process.cwd(), {
      signal: controller.signal,
      status: message => console.log(message),
      async choose(registrations) {
        if (!registrations.length) return undefined;
        console.log('Saved Tutor registrations on this machine (identity remains private):');
        registrations.forEach((row, index) => console.log(`${index + 1}: ${row.id.slice(0, 8)} — ${row.status}`));
        console.log('0: Register a new ChatGPT account/workspace. The selected registration will be signed out after this check.');
        const terminal = createInterface({ input: process.stdin, output: process.stdout });
        const timer = setTimeout(stop, 10 * 60 * 1000);
        try {
          const answer = await terminal.question('Registration number: ', { signal: controller.signal });
          if (!/^(0|[1-9][0-9]*)$/.test(answer) || Number(answer) > registrations.length) throw new Error('selection');
          return Number(answer) === 0 ? undefined : registrations[Number(answer) - 1].id;
        } finally { clearTimeout(timer); terminal.close(); }
      },
    }, process.argv[3] ?? 'Learning'), toolVersion: JSON.parse(await readFile('package.json', 'utf8')).version };
  } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
  const path = `work/phase3-oauth-${id}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify(report, null, 2)); console.log(`Report saved: ${path}`);
  if (report.result?.remoteRevocation === 'unconfirmed') console.log('Local sign-out finished; remote revocation was not confirmed. Disconnect Tutor in ChatGPT Settings → Apps.');
  if (!report.passed) process.exitCode = 1;
}

try { await main(); }
catch { console.log(JSON.stringify({ passed: false, failure: 'oauth_check_setup_failed', modelRequests: 0, liveReadiness: 'blocked' })); process.exitCode = 1; }
