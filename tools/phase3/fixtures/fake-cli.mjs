#!/usr/bin/env node
// Synthetic native-launch target. No official CLI, authentication, vault reads,
// network, tools or model requests. Tests supply an isolated fake npm package.
import { readSync, writeSync, readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const folder = dirname(fileURLToPath(import.meta.url));
const scenario = JSON.parse(readFileSync(join(folder, 'scenario.json'), 'utf8'));
const stage = process.argv.includes('--version') ? 'version' : process.argv.includes('generate-json-schema') ? 'schema' : 'server';
if (scenario.logUtilities && stage !== 'server') appendFileSync(join(folder, 'utilities.jsonl'), JSON.stringify({ stage, pid: process.pid, cwd: process.cwd() }) + '\n');
if (scenario.stallStage === stage) {
  setInterval(() => {}, 1000);
  await new Promise(() => {});
}
if (process.argv.includes('--version')) {
  if (scenario.stall) setInterval(() => {}, 1000);
  else if (scenario.overflow) writeSync(1, 'x'.repeat(9000));
  else writeSync(1, `codex-cli ${scenario.version ?? '0.162.1'}\n`);
} else if (process.argv.includes('generate-json-schema')) {
  const out = process.argv[process.argv.indexOf('--out') + 1];
  mkdirSync(join(out, 'v2'), { recursive: true });
  writeFileSync(join(out, 'ClientRequest.json'), JSON.stringify(scenario.schema));
  writeFileSync(join(out, 'v2/GetAccountRateLimitsResponse.json'), JSON.stringify(scenario.allowance));
} else {
  writeFileSync(join(folder, 'started.json'), JSON.stringify({ pid: process.pid, cwd: process.cwd(), args: process.argv.slice(2) }));
  const chunk = Buffer.alloc(8192); let input = '';
  for (;;) {
    const length = readSync(0, chunk, 0, chunk.length, null);
    if (!length) break;
    input += chunk.subarray(0, length).toString('utf8');
    let end;
    while ((end = input.indexOf('\n')) >= 0) {
      const msg = JSON.parse(input.slice(0, end)); input = input.slice(end + 1);
      if (msg.id !== undefined) writeSync(1, JSON.stringify({ id: msg.id, result: {} }) + '\n');
    }
  }
}
