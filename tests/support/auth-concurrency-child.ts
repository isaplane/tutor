import { exerciseConcurrencyChild, readConcurrencyInput, childFailure } from '../../tools/phase3/auth-concurrency-worker';
import { fixtureProtector, FIXTURE_FILE_ACCESS } from './local-protection';

// Separate test-only entry point. The production Windows child has no fixture
// key/policy option. Only generated AES bytes cross this private test pipe.
async function main() {
  const raw = await readConcurrencyInput() as { fixtureKey: string; input: unknown };
  if (!/^[a-f0-9]{64}$/.test(raw.fixtureKey)) throw new Error('fixture_key_refused');
  const key = Buffer.from(raw.fixtureKey, 'hex');
  try { return await exerciseConcurrencyChild(raw.input, { protector: fixtureProtector(key), access: FIXTURE_FILE_ACCESS }); }
  finally { key.fill(0); }
}
void main().then(result => process.stdout.write(JSON.stringify(result)), error => process.stdout.write(JSON.stringify(childFailure(error))));
