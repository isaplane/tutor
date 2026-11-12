import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { LocalProtectionFailure } from '../../src/providers/local-protection';
import type { LocalDataProtector } from '../../src/providers/local-protection';
import type { CredentialFileAccess } from '../../src/providers/credential-file-access';

/** Explicit fixture cipher/access policy. Neither can certify Windows DPAPI/ACLs. */
export function fixtureProtector(): LocalDataProtector {
  const key = randomBytes(32);
  return {
    async protect(data, entropy) {
      const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv); cipher.setAAD(entropy);
      return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
    },
    async unprotect(data, entropy) {
      try {
        const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)); cipher.setAAD(entropy); cipher.setAuthTag(data.subarray(-16));
        return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]);
      } catch { throw new LocalProtectionFailure('local_protection_failed'); }
    },
  };
}
export const FIXTURE_FILE_ACCESS: CredentialFileAccess = {
  async initializeEmptyDirectory() {}, async verifyDirectory() {}, async verifyFile() {},
};
