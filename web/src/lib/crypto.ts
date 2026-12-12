// Client-side AES-256-GCM + PBKDF2-SHA256 encryption for Vigil recovery capsules.
// Plaintext and passphrases never leave the user's browser; only compact v1 ciphertext
// is stored on-chain (and deleted via PurgeCapsule after settlement to reclaim deposit).

const PBKDF2_ITERATIONS = 120_000;

function toB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptCapsule(plaintext: string, passphrase: string): Promise<string> {
  if (!plaintext.trim()) throw new Error('Recovery note cannot be empty');
  if (passphrase.length < 4) throw new Error('Passphrase must be at least 4 characters');

  const salt = crypto.getRandomValues(new Uint8Array(12));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return `v1:${toB64(salt)}:${toB64(iv)}:${toB64(new Uint8Array(cipherBuf))}`;
}

export async function decryptCapsule(payload: string, passphrase: string): Promise<string> {
  const parts = payload.trim().split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Unsupported capsule format (expected v1:<salt>:<iv>:<ciphertext>)');
  }
  const salt = fromB64(parts[1]);
  const iv = fromB64(parts[2]);
  const cipher = fromB64(parts[3]);
  const key = await deriveKey(passphrase, salt);
  try {
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipher as BufferSource,
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('Decryption failed: wrong passphrase or corrupted capsule');
  }
}

// Estimated Gno storage deposit (~100 ugnot per stored byte on onyx-1 / gnoland-1).
export function estimateStorageDepositUgnot(bytes: number): number {
  if (bytes <= 0) return 0;
  return (bytes + 64) * 100;
}
