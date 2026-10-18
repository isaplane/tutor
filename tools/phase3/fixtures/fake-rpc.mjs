// Synthetic subprocess only. No authentication, files, network or tool execution.
// Raw pipe I/O also works in the managed Node runtime where child process.stdout
// silently drops piped writes. These descriptors are stdin/stdout, not vault files.
import { readSync, writeSync } from 'node:fs';
const mode = process.argv[2], buffer = Buffer.alloc(4096);
let pending = '';
for (;;) {
  const count = readSync(0, buffer, 0, buffer.length, null);
  if (!count) break;
  pending += buffer.subarray(0, count).toString('utf8');
  let newline;
  while ((newline = pending.indexOf('\n')) >= 0) {
    const request = JSON.parse(pending.slice(0, newline)); pending = pending.slice(newline + 1);
    if (mode === 'stall') continue;
    if (mode === 'overflow') { writeSync(1, 'x'.repeat(270_000)); continue; }
    if (mode === 'server-request') { writeSync(1, JSON.stringify({ id: 99, method: 'item/commandExecution/requestApproval', params: { secret: 'private' } }) + '\n'); continue; }
    if (mode === 'tool') { writeSync(1, JSON.stringify({ method: 'item/started', params: { item: { type: 'commandExecution' } } }) + '\n'); continue; }
    if (mode === 'malformed') { writeSync(1, '{not-json}\n'); continue; }
    if (mode === 'missing-result') { writeSync(1, JSON.stringify({ id: request.id }) + '\n'); continue; }
    const response = Buffer.from(JSON.stringify({ id: request.id, result: { text: 'α🙂' } }) + '\n');
    for (const byte of response) writeSync(1, Buffer.from([byte]));
  }
}
if (mode === 'ignore-eof') setInterval(() => {}, 1000);
