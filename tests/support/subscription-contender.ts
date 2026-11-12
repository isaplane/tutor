import { LocalCredentialStore } from '../../src/providers/credential-store';
import { SubscriptionSessions, subscriptionFailureCode } from '../../src/providers/subscription-session';
import { FIXTURE_FILE_ACCESS } from './local-protection';

// Synthetic child-process contender. It must fail at the lease, before decryption
// or any HTTP request; no credentials/cipher key are passed to this process.
async function main() {
  const [localAppData, root, id] = process.argv.slice(2);
  if (!localAppData || !root || !id) throw new Error('fixture_arguments');
  const neverDecrypt = { async protect(): Promise<Buffer> { throw new Error('unexpected_encrypt'); },
    async unprotect(): Promise<Buffer> { throw new Error('unexpected_decrypt'); } };
  const store = await LocalCredentialStore.open({ root, localAppData, scope: 'c'.repeat(64), excludedRoots: [] }, neverDecrypt, FIXTURE_FILE_ACCESS);
  await new SubscriptionSessions(store).refresh(id);
}
void main().then(() => { process.stdout.write('unexpected_success'); process.exitCode = 1; }, error => {
  const code = subscriptionFailureCode(error); process.stdout.write(code); process.exitCode = code === 'credential_store_busy' ? 0 : 1;
});
