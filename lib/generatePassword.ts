// Password generator. Runs wherever it's called (the browser, for the vault
// UI), so generated passwords never travel to the server. Uses the Web Crypto
// CSPRNG with rejection sampling, so every character is equally likely, and a
// Fisher-Yates shuffle driven by the same CSPRNG.

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+[]{}|;:,.<>?';

export const MIN_LENGTH = 8;
export const MAX_LENGTH = 128;

/** Uniform random integer in [0, max) from the Web Crypto CSPRNG, without modulo bias. */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) {
    throw new Error('max must be an integer between 1 and 2^32');
  }
  const limit = Math.floor(2 ** 32 / max) * max; // largest multiple of max below 2^32
  const buf = new Uint32Array(1);
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

function pick(chars: string): string {
  return chars[secureRandomInt(chars.length)];
}

/**
 * Generate a password of `length` characters with at least one upper-case
 * letter, lower-case letter, digit and symbol.
 */
const generatePassword = (length: number = 20): string => {
  if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
    throw new Error(`Password length must be a whole number from ${MIN_LENGTH} to ${MAX_LENGTH}.`);
  }

  const all = UPPER + LOWER + DIGITS + SYMBOLS;
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < length) chars.push(pick(all));

  // Fisher-Yates shuffle so the guaranteed characters can land anywhere.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
};

export default generatePassword;
