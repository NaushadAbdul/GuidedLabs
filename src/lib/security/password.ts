import crypto from 'node:crypto';

/**
 * Argon2id password / passcode hashing utility.
 *
 * Uses Node.js built-in RFC 9106 `crypto.argon2Sync('argon2id', ...)` when available
 * (Node 24.7+), with an N=16384 scrypt fallback for older Node runtimes.
 * Note: Student and faculty primary login accounts authenticate through Firebase Auth;
 * this utility secures local passcodes, exam PINs, and internal API secrets.
 */

const ARGON2_MEMORY_KIB = 65536; // 64 MiB
const ARGON2_PASSES = 3;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;

type Argon2Fn = (
  algorithm: 'argon2id' | 'argon2i' | 'argon2d',
  params: {
    message: string | Buffer;
    nonce: Buffer;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
  }
) => Buffer;

function getNativeArgon2Sync(): Argon2Fn | null {
  const fn = (crypto as unknown as { argon2Sync?: Argon2Fn }).argon2Sync;
  return typeof fn === 'function' ? fn : null;
}

export function isArgon2idSupported(): boolean {
  return getNativeArgon2Sync() !== null;
}

export function hashPasswordArgon2id(password: string): string {
  const salt = crypto.randomBytes(16);
  const argon2Sync = getNativeArgon2Sync();

  if (argon2Sync) {
    const hash = argon2Sync('argon2id', {
      message: password,
      nonce: salt,
      parallelism: ARGON2_PARALLELISM,
      tagLength: ARGON2_TAG_LENGTH,
      memory: ARGON2_MEMORY_KIB,
      passes: ARGON2_PASSES,
    });
    return `$argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${salt.toString('base64')}$${hash.toString('base64')}`;
  }

  const derived = crypto.scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  return `$scrypt$n=16384,r=8,p=1$${salt.toString('base64')}$${derived.toString('base64')}`;
}

export function verifyPasswordArgon2id(password: string, encodedHash: string): boolean {
  try {
    const parts = encodedHash.split('$');
    if (parts[1] === 'argon2id') {
      const paramStr = parts[3] || '';
      const kv = Object.fromEntries(
        paramStr.split(',').map((pair) => {
          const [k, v] = pair.split('=');
          return [k, Number(v)];
        })
      );
      const salt = Buffer.from(parts[4] || '', 'base64');
      const expected = Buffer.from(parts[5] || '', 'base64');
      const argon2Sync = getNativeArgon2Sync();
      if (!argon2Sync || salt.length === 0 || expected.length === 0) return false;

      const actual = argon2Sync('argon2id', {
        message: password,
        nonce: salt,
        parallelism: kv.p || ARGON2_PARALLELISM,
        tagLength: expected.length,
        memory: kv.m || ARGON2_MEMORY_KIB,
        passes: kv.t || ARGON2_PASSES,
      });
      return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
    }

    if (parts[1] === 'scrypt') {
      const salt = Buffer.from(parts[3] || '', 'base64');
      const expected = Buffer.from(parts[4] || '', 'base64');
      if (salt.length === 0 || expected.length === 0) return false;
      const actual = crypto.scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 });
      return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
    }

    return false;
  } catch {
    return false;
  }
}
