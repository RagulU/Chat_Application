/**
 * Pure-TypeScript NIST P-256 (secp256r1) ECDSA + SHA-256 implementation using BigInt
 * and window.crypto.getRandomValues so device binding works both over HTTPS/localhost
 * and over plain HTTP Wi-Fi LAN IPs where WebAuthn/crypto.subtle are restricted.
 */
const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
const A = P - 3n;
const B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const GX = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n;
const GY = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n;

const SPKI_PREFIX = new Uint8Array([
  0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
  0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, 0x03, 0x42, 0x00,
]);

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256(data: Uint8Array): Uint8Array {
  const len = data.length;
  const bitLen = len * 8;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < paddedLen; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] = view.getUint32(i + t * 4, false);
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
  return out;
}

type JPoint = readonly [bigint, bigint, bigint];
const ZERO: JPoint = [0n, 1n, 0n];

function mod(a: bigint, m = P): bigint {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

function modInv(a: bigint, m = P): bigint {
  let t = 0n;
  let newT = 1n;
  let r = m;
  let newR = mod(a, m);
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) throw new Error('Inverse does not exist');
  return t < 0n ? t + m : t;
}

function jDouble(pt: JPoint): JPoint {
  const [X1, Y1, Z1] = pt;
  if (Z1 === 0n || Y1 === 0n) return ZERO;
  const Y1sq = mod(Y1 * Y1);
  const S = mod(4n * X1 * Y1sq);
  const Z1sq = mod(Z1 * Z1);
  const Z1quad = mod(Z1sq * Z1sq);
  const M = mod(3n * X1 * X1 + A * Z1quad);
  const X3 = mod(M * M - 2n * S);
  const Y3 = mod(M * (S - X3) - 8n * Y1sq * Y1sq);
  const Z3 = mod(2n * Y1 * Z1);
  return [X3, Y3, Z3];
}

function jAdd(p1: JPoint, p2: JPoint): JPoint {
  const [X1, Y1, Z1] = p1;
  const [X2, Y2, Z2] = p2;
  if (Z1 === 0n) return p2;
  if (Z2 === 0n) return p1;

  const Z1sq = mod(Z1 * Z1);
  const Z2sq = mod(Z2 * Z2);
  const U1 = mod(X1 * Z2sq);
  const U2 = mod(X2 * Z1sq);
  const S1 = mod(Y1 * Z2 * Z2sq);
  const S2 = mod(Y2 * Z1 * Z1sq);

  if (U1 === U2) {
    if (S1 !== S2) return ZERO;
    return jDouble(p1);
  }

  const H = mod(U2 - U1);
  const R = mod(S2 - S1);
  const Hsq = mod(H * H);
  const Hcu = mod(H * Hsq);
  const U1Hsq = mod(U1 * Hsq);
  const X3 = mod(R * R - Hcu - 2n * U1Hsq);
  const Y3 = mod(R * (U1Hsq - X3) - S1 * Hcu);
  const Z3 = mod(H * Z1 * Z2);
  return [X3, Y3, Z3];
}

function scalarMul(k: bigint, gx = GX, gy = GY): [bigint, bigint] {
  let acc: JPoint = ZERO;
  let base: JPoint = [gx, gy, 1n];
  let n = k;
  while (n > 0n) {
    if (n & 1n) acc = jAdd(acc, base);
    base = jDouble(base);
    n >>= 1n;
  }
  const [X, Y, Z] = acc;
  if (Z === 0n) throw new Error('Point at infinity');
  const zInv = modInv(Z, P);
  const zInv2 = mod(zInv * zInv, P);
  const zInv3 = mod(zInv2 * zInv, P);
  return [mod(X * zInv2, P), mod(Y * zInv3, P)];
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return BigInt('0x' + (hex || '0'));
}

function bigIntTo32Bytes(num: bigint): Uint8Array {
  const hex = num.toString(16).padStart(64, '0');
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomScalar(): bigint {
  const rand = typeof window !== 'undefined' ? window.crypto : globalThis.crypto;
  const buf = new Uint8Array(32);
  while (true) {
    rand.getRandomValues(buf);
    const k = bytesToBigInt(buf);
    if (k >= 1n && k < N) return k;
  }
}

export function generateKeyPair(): {
  privateScalarHex: string;
  spkiBytes: Uint8Array;
  credentialDigestBytes: Uint8Array;
} {
  const d = randomScalar();
  const [qx, qy] = scalarMul(d);

  const lhs = mod(qy * qy);
  const rhs = mod(qx * qx * qx + A * qx + B);
  if (lhs !== rhs) {
    throw new Error('Generated point failed curve check');
  }

  const spki = new Uint8Array(SPKI_PREFIX.length + 65);
  spki.set(SPKI_PREFIX, 0);
  spki[SPKI_PREFIX.length] = 0x04;
  spki.set(bigIntTo32Bytes(qx), SPKI_PREFIX.length + 1);
  spki.set(bigIntTo32Bytes(qy), SPKI_PREFIX.length + 33);

  const credDigest = sha256(spki);
  return {
    privateScalarHex: d.toString(16).padStart(64, '0'),
    spkiBytes: spki,
    credentialDigestBytes: credDigest,
  };
}

export function signBytes(privateScalarHex: string, messageBytes: Uint8Array): Uint8Array {
  const d = BigInt('0x' + privateScalarHex);
  const digest = sha256(messageBytes);
  const z = mod(bytesToBigInt(digest), N);

  while (true) {
    const k = randomScalar();
    const [x1] = scalarMul(k);
    const r = mod(x1, N);
    if (r === 0n) continue;
    const s = mod(modInv(k, N) * (z + r * d), N);
    if (s === 0n) continue;

    const sig = new Uint8Array(64);
    sig.set(bigIntTo32Bytes(r), 0);
    sig.set(bigIntTo32Bytes(s), 32);
    return sig;
  }
}
