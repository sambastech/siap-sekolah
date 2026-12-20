import { describe, expect, it } from '@jest/globals';
import {
  base32Decode,
  base32Encode,
  decryptSecret,
  encryptSecret,
  generateHotp,
  generateTotp,
  generateTotpSecret,
  verifyTotp,
} from './sa-totp.js';

describe('sa-totp (RFC6238 / RFC4226 + AES-256-GCM)', () => {
  // Official RFC4226 / RFC6238 SHA-1 test secret "12345678901234567890"
  const rfcSecretRaw = Buffer.from('12345678901234567890', 'ascii');
  const rfcSecretBase32 = base32Encode(rfcSecretRaw);

  it('encodes and decodes base32 cleanly', () => {
    expect(rfcSecretBase32).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(rfcSecretBase32).toString('ascii')).toBe('12345678901234567890');
  });

  it('matches official RFC4226 HOTP vectors', () => {
    const vectors = ['755224', '287082', '359152', '969429', '338314'];
    vectors.forEach((expected, i) => {
      expect(generateHotp(rfcSecretRaw, BigInt(i), 6)).toBe(expected);
    });
  });

  it('matches RFC6238 TOTP SHA-1 timestamp vector (59s -> 287082)', () => {
    expect(generateTotp(rfcSecretBase32, 59_000, 30, 6)).toBe('287082');
    expect(verifyTotp(rfcSecretBase32, '287082', 59_000)).toBe(true);
    expect(verifyTotp(rfcSecretBase32, '287082', 89_000)).toBe(true); // +1 step tolerance
    expect(verifyTotp(rfcSecretBase32, '000000', 59_000)).toBe(false);
  });

  it('encrypts and decrypts secrets using AES-256-GCM', () => {
    const secret = generateTotpSecret();
    const enc = encryptSecret(secret);
    expect(enc).not.toContain(secret);
    expect(decryptSecret(enc)).toBe(secret);
  });
});
