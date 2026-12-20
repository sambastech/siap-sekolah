import { generateSessionToken, hashSessionToken, SESSION_COOKIE } from './session-token.js';

describe('session token', () => {
  it('uses the sid cookie name', () => {
    expect(SESSION_COOKIE).toBe('sid');
  });

  it('generates 32 random bytes as base64url', () => {
    const token = generateSessionToken();
    expect(token).toHaveLength(43);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('hashes deterministically to sha256 hex', () => {
    const token = generateSessionToken();
    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
    expect(hashSessionToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashSessionToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('produces different tokens and hashes', () => {
    const a = generateSessionToken();
    const b = generateSessionToken();
    expect(a).not.toBe(b);
    expect(hashSessionToken(a)).not.toBe(hashSessionToken(b));
  });
});
