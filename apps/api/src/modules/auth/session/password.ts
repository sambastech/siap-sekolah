import { randomInt } from 'node:crypto';
import argon2 from 'argon2';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 200;
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/s;
export const PASSWORD_RULE_MESSAGE = `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter dan harus kombinasi huruf dan angka`;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export function passwordPolicyError(
  password: string,
  ctx: { email: string; currentPassword?: string },
): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || !PASSWORD_PATTERN.test(password)) {
    return PASSWORD_RULE_MESSAGE;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter`;
  }
  if (ctx.currentPassword !== undefined && password === ctx.currentPassword) {
    return 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini';
  }
  const localPart = ctx.email.split('@')[0]?.trim().toLowerCase() ?? '';
  if (localPart.length >= 3 && password.toLowerCase().includes(localPart)) {
    return 'Kata sandi tidak boleh memuat nama email Anda';
  }
  return null;
}

const TEMP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const TEMP_LENGTH = 16;

export function generateTemporaryPassword(email: string): string {
  for (;;) {
    let out = '';
    for (let i = 0; i < TEMP_LENGTH; i++) out += TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)];
    if (passwordPolicyError(out, { email }) === null) return out;
  }
}
