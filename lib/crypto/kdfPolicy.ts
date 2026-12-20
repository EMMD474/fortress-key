import type { KdfParams } from './types';

// Bounds on the Argon2id parameters a client will accept. The salt endpoint is
// served by the server, so without a floor a compromised or malicious server
// could hand out trivially cheap parameters (e.g. 8 KiB, 1 pass), collect the
// resulting login verifier, and brute-force the master password offline. The
// ceiling stops the reverse: parameters so large they freeze the browser or
// let a client make the server store something absurd.

/** Weakest accepted settings: the current defaults (OWASP range for Argon2id). */
export const MIN_KDF_PARAMS = {
  memoryKiB: 64 * 1024,
  iterations: 3,
  parallelism: 1,
} as const;

/** Strongest accepted settings: 1 GiB, 20 passes, 8 lanes. */
export const MAX_KDF_PARAMS = {
  memoryKiB: 1024 * 1024,
  iterations: 20,
  parallelism: 8,
} as const;

export const SUPPORTED_KDF_VERSIONS = [1] as const;

function isInt(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n);
}

/** True when `params` is a well-formed Argon2id setting within policy. */
export function isAcceptableKdfParams(params: unknown): params is KdfParams {
  if (!params || typeof params !== 'object') return false;
  const p = params as Record<string, unknown>;
  if (!isInt(p.version) || !(SUPPORTED_KDF_VERSIONS as readonly number[]).includes(p.version)) {
    return false;
  }
  for (const key of ['memoryKiB', 'iterations', 'parallelism'] as const) {
    const value = p[key];
    if (!isInt(value)) return false;
    if (value < MIN_KDF_PARAMS[key] || value > MAX_KDF_PARAMS[key]) return false;
  }
  return true;
}

/** Throw unless `params` is within policy. Use on every value that came from the network. */
export function assertAcceptableKdfParams(params: unknown): asserts params is KdfParams {
  if (!isAcceptableKdfParams(params)) {
    throw new Error(
      'The server sent unsafe key-derivation settings. Not sending your password; please contact the administrator.',
    );
  }
}
