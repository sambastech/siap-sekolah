export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/s;
export const PASSWORD_RULE_MESSAGE = `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter dan harus kombinasi huruf dan angka`;
export const PASSWORD_HINT = `Minimal ${PASSWORD_MIN_LENGTH} karakter, kombinasi huruf dan angka.`;

export function isValidPassword(value: string): boolean {
  return value.length >= PASSWORD_MIN_LENGTH && PASSWORD_PATTERN.test(value);
}
