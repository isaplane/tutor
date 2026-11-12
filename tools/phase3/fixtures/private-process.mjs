// Private-transport fixture only. Generated test bytes, no credentials/network.
import { readSync, writeSync } from 'node:fs';
const mode = process.argv[2];
if (mode === 'echo') {
  writeSync(2, 'private synthetic stderr');
  const buffer = Buffer.alloc(1024);
  for (;;) { const n = readSync(0, buffer, 0, buffer.length, null); if (!n) break; writeSync(1, buffer.subarray(0, n)); }
} else if (mode === 'fail') {
  writeSync(2, 'private synthetic stderr'); process.exitCode = 1;
} else if (mode === 'overflow') {
  writeSync(1, Buffer.alloc(220_000)); process.stdin.resume(); setInterval(() => {}, 1000);
} else if (mode === 'stall') {
  process.stdin.resume(); setInterval(() => {}, 1000);
} else process.exitCode = 2;
