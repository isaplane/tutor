import { resolve } from 'node:path';
import { createWindowsCredentialAccess } from '../../src/providers/credential-file-access';
import { createWindowsProtector } from '../../src/providers/local-protection';
import { childFailure, concurrencyInputSchema, exerciseConcurrencyChild, readConcurrencyInput, requireProbe } from './auth-concurrency-worker';

async function main() {
  const input = concurrencyInputSchema.parse(await readConcurrencyInput());
  requireProbe(process.platform === 'win32' && process.env.LOCALAPPDATA && input.local === resolve(process.env.LOCALAPPDATA));
  return exerciseConcurrencyChild(input, { protector: createWindowsProtector(), access: createWindowsCredentialAccess() });
}
void main().then(result => process.stdout.write(JSON.stringify(result)), error => process.stdout.write(JSON.stringify(childFailure(error))));
