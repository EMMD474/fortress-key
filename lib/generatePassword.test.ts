import { describe, it, expect } from 'vitest';
import generatePassword, { secureRandomInt, MIN_LENGTH, MAX_LENGTH } from './generatePassword';

describe('generatePassword', () => {
  it('honours the requested length', () => {
    expect(generatePassword(8)).toHaveLength(8);
    expect(generatePassword(32)).toHaveLength(32);
    expect(generatePassword()).toHaveLength(20);
  });

  it('always includes each character class', () => {
    for (let i = 0; i < 200; i++) {
      const pw = generatePassword(MIN_LENGTH);
      expect(pw).toMatch(/[A-Z]/);
      expect(pw).toMatch(/[a-z]/);
      expect(pw).toMatch(/[0-9]/);
      expect(pw).toMatch(/[^A-Za-z0-9]/);
    }
  });

  it('rejects lengths outside the allowed range', () => {
    expect(() => generatePassword(MIN_LENGTH - 1)).toThrow();
    expect(() => generatePassword(MAX_LENGTH + 1)).toThrow();
    expect(() => generatePassword(12.5)).toThrow();
  });

  it('does not repeat', () => {
    expect(generatePassword(24)).not.toBe(generatePassword(24));
  });
});

describe('secureRandomInt', () => {
  it('stays in range and covers every value', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const n = secureRandomInt(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
      seen.add(n);
    }
    expect(seen.size).toBe(7);
  });
});
