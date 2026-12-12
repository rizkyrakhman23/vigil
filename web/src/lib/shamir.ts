/**
 * Pure TypeScript GF(2^8) Shamir's Secret Sharing (AES polynomial 0x11B).
 * Mathematically identical to gno/p/shamir/shamir.gno so shards created in the
 * browser can be verified or reconstructed identically on-chain or off-chain.
 */

export interface ShamirShare {
  index: number; // 1..255
  data: Uint8Array;
}

function gfAdd(a: number, b: number): number {
  return (a ^ b) & 0xff;
}

function gfMul(a: number, b: number): number {
  let p = 0;
  let x = a & 0xff;
  let y = b & 0xff;
  for (let i = 0; i < 8; i++) {
    if ((y & 1) !== 0) p ^= x;
    const hi = (x & 0x80) !== 0;
    x = (x << 1) & 0xff;
    if (hi) x ^= 0x1b;
    y >>= 1;
  }
  return p;
}

function gfInv(a: number): number {
  if (a === 0) throw new Error('Division by zero in GF(256)');
  let res = 1;
  let base = a & 0xff;
  let exp = 254;
  while (exp > 0) {
    if ((exp & 1) !== 0) res = gfMul(res, base);
    base = gfMul(base, base);
    exp >>= 1;
  }
  return res;
}

function gfDiv(a: number, b: number): number {
  if (a === 0) return 0;
  return gfMul(a, gfInv(b));
}

function evalPoly(coeffs: Uint8Array, x: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = gfAdd(gfMul(acc, x), coeffs[i]);
  }
  return acc;
}

/**
 * Splits UTF-8 plaintext into `total` GF(256) shares requiring `threshold` shares to reconstruct.
 */
export function splitSecret(plaintext: string, threshold: number, total: number): ShamirShare[] {
  const secret = new TextEncoder().encode(plaintext);
  if (secret.length === 0) throw new Error('Secret cannot be empty');
  if (threshold < 2 || threshold > total || total > 16) {
    throw new Error('Threshold must be in [2, total] and total <= 16');
  }

  const shares: ShamirShare[] = Array.from({ length: total }, (_, idx) => ({
    index: idx + 1,
    data: new Uint8Array(secret.length),
  }));

  const coeffs = new Uint8Array(threshold);
  const randBuf = new Uint8Array(threshold - 1);

  for (let pos = 0; pos < secret.length; pos++) {
    coeffs[0] = secret[pos];
    crypto.getRandomValues(randBuf);
    // Guarantee leading coefficient is non-zero
    if (randBuf[randBuf.length - 1] === 0) randBuf[randBuf.length - 1] = 1;
    coeffs.set(randBuf, 1);

    for (let j = 0; j < total; j++) {
      shares[j].data[pos] = evalPoly(coeffs, shares[j].index);
    }
  }
  return shares;
}

/**
 * Reconstructs plaintext from >= 2 distinct GF(256) shares via Lagrange interpolation at x = 0.
 */
export function combineShares(shares: ShamirShare[]): string {
  const k = shares.length;
  if (k < 2) throw new Error('Need at least 2 shares to reconstruct');
  const secretLen = shares[0].data.length;
  const seen = new Set<number>();

  for (const s of shares) {
    if (s.index <= 0 || s.index > 255) throw new Error('Invalid share index');
    if (seen.has(s.index)) throw new Error('Duplicate share index');
    seen.add(s.index);
    if (s.data.length !== secretLen) throw new Error('Mismatched share lengths');
  }

  const weights = new Uint8Array(k);
  for (let i = 0; i < k; i++) {
    let num = 1;
    let den = 1;
    const xi = shares[i].index;
    for (let j = 0; j < k; j++) {
      if (i === j) continue;
      const xj = shares[j].index;
      num = gfMul(num, xj);
      den = gfMul(den, gfAdd(xj, xi));
    }
    weights[i] = gfDiv(num, den);
  }

  const out = new Uint8Array(secretLen);
  for (let pos = 0; pos < secretLen; pos++) {
    let acc = 0;
    for (let i = 0; i < k; i++) {
      acc = gfAdd(acc, gfMul(shares[i].data[pos], weights[i]));
    }
    out[pos] = acc;
  }
  return new TextDecoder().decode(out);
}

export function encodeShare(s: ShamirShare): string {
  const hex = Array.from(s.data)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `sh1:${s.index}:${hex}`;
}

export function decodeShare(raw: string): ShamirShare {
  const parts = raw.trim().split(':');
  if (parts.length !== 3 || parts[0] !== 'sh1') {
    throw new Error('Invalid share format (expected sh1:<idx>:<hex>)');
  }
  const index = Number(parts[1]);
  const hex = parts[2];
  if (!Number.isInteger(index) || index < 1 || index > 255 || hex.length % 2 !== 0) {
    throw new Error('Corrupted share index or hex payload');
  }
  const data = new Uint8Array(hex.length / 2);
  for (let i = 0; i < data.length; i++) {
    data[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return { index, data };
}
