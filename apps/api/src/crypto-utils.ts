let nodeCreateHmac: ((algorithm: string, key: any) => any) | null = null;
if (typeof window === 'undefined') {
  try {
    const nodeCrypto = await import(/* @vite-ignore */ 'node:crypto');
    nodeCreateHmac = nodeCrypto.createHmac;
  } catch (e) {
    // browser or sandboxed
  }
}

/**
 * Universal Portable Cryptographic Helpers (Node.js + Browser + React Native)
 * Provides HMAC-SHA256 signing, single-use token generation, and constant-time string equality.
 */

// Simple, fast portable SHA-256 implementation
function sha256(ascii: string): Uint8Array {
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let lengthProperty = 'length';
  let i = 0;
  let j = 0;
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii[lengthProperty] * 8;

  let hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 300; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  hash = hash.slice(0, 8);

  ascii += '\x80';
  while ((ascii[lengthProperty] % 64) - 56) ascii += '\x00';
  for (i = 0; i < ascii[lengthProperty]; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) return new Uint8Array(32);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0;
  words[words[lengthProperty]] = asciiBitLength;

  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash;
    hash = hash.slice(0, 8);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const s0 =
        ((w15 >>> 7) | (w15 << 25)) ^
        ((w15 >>> 18) | (w15 << 14)) ^
        (w15 >>> 3);
      const s1 =
        ((w2 >>> 17) | (w2 << 15)) ^
        ((w2 >>> 19) | (w2 << 13)) ^
        (w2 >>> 10);
      w[i] =
        i < 16
          ? w[i]
          : (w[i - 16] + s0 + w[i - 7] + s1) | 0;

      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const maj =
        (hash[0] & hash[1]) ^
        (hash[0] & hash[2]) ^
        (hash[1] & hash[2]);
      const sigma0 =
        ((hash[0] >>> 2) | (hash[0] << 30)) ^
        ((hash[0] >>> 13) | (hash[0] << 19)) ^
        ((hash[0] >>> 22) | (hash[0] << 10));
      const sigma1 =
        ((hash[4] >>> 6) | (hash[4] << 26)) ^
        ((hash[4] >>> 11) | (hash[4] << 21)) ^
        ((hash[4] >>> 25) | (hash[4] << 7));

      const temp1 =
        hash[7] + sigma1 + ch + k[i] + w[i];
      const temp2 = sigma0 + maj;

      hash = [
        (temp1 + temp2) | 0,
        hash[0],
        hash[1],
        hash[2],
        (hash[3] + temp1) | 0,
        hash[4],
        hash[5],
        hash[6],
      ];
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  const output = new Uint8Array(32);
  for (i = 0; i < 8; i++) {
    output[i * 4] = (hash[i] >>> 24) & 0xff;
    output[i * 4 + 1] = (hash[i] >>> 16) & 0xff;
    output[i * 4 + 2] = (hash[i] >>> 8) & 0xff;
    output[i * 4 + 3] = hash[i] & 0xff;
  }
  return output;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Universal HMAC-SHA256 implementation
 */
export function hmacSha256(key: string, message: string): string {
  if (nodeCreateHmac) {
    return nodeCreateHmac('sha256', key).update(message).digest('hex');
  }

  const blockSize = 64;
  let keyBytes = new TextEncoder().encode(key);

  if (keyBytes.length > blockSize) {
    keyBytes = sha256(key);
  }

  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);

  const oPad = new Uint8Array(blockSize);
  const iPad = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i++) {
    oPad[i] = paddedKey[i] ^ 0x5c;
    iPad[i] = paddedKey[i] ^ 0x36;
  }

  const innerMsg = new TextEncoder().encode(message);
  const innerConcat = new Uint8Array(blockSize + innerMsg.length);
  innerConcat.set(iPad);
  innerConcat.set(innerMsg, blockSize);
  const innerHash = sha256(new TextDecoder('latin1').decode(innerConcat));

  const outerConcat = new Uint8Array(blockSize + innerHash.length);
  outerConcat.set(oPad);
  outerConcat.set(innerHash, blockSize);
  const outerHash = sha256(new TextDecoder('latin1').decode(outerConcat));

  return bytesToHex(outerHash);
}

/**
 * Constant-time string equality check to prevent timing attacks
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Generate random hex string for tokens and unique JTIs
 */
export function generateRandomHex(byteCount: number = 8): string {
  const bytes = new Uint8Array(byteCount);
  const webCrypto = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;
  if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
    webCrypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteCount; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

/**
 * Base64 helper for offline QR payload
 */
export function base64Encode(str: string): string {
  if (typeof btoa !== 'undefined') {
    return btoa(unescape(encodeURIComponent(str)));
  } else if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  return '';
}

export function base64Decode(b64: string): string {
  if (typeof atob !== 'undefined') {
    return decodeURIComponent(escape(atob(b64)));
  } else if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  return '';
}
