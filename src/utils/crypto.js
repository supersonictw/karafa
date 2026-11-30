import aesjs from 'aes-js';

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;
const GCM_IV_BYTES = 12;
const V2_PREFIX = 'v2:';

function getCryptoProvider() {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    return window.crypto;
  }
  if (typeof self !== 'undefined' && self.crypto && self.crypto.subtle) {
    return self.crypto;
  }
  throw new Error('Web Crypto API is not available in this environment.');
}

function getRandomBytes(length) {
  const provider = getCryptoProvider();
  const bytes = new Uint8Array(length);
  provider.getRandomValues(bytes);
  return bytes;
}

function encodeUtf8(str) {
  return new TextEncoder().encode(str);
}

function decodeUtf8(bytes) {
  return new TextDecoder().decode(bytes);
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new Error('DECRYPTION_FAILED');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function deriveAesGcmKey(password, salt) {
  const { subtle } = getCryptoProvider();
  const keyMaterial = await subtle.importKey(
    'raw',
    encodeUtf8(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts plaintext using PBKDF2-HMAC-SHA256 + AES-256-GCM (authenticated encryption).
 * Output format: `v2:<saltHex>:<ivHex>:<ciphertextHex>`
 */
export async function encrypt(text, password) {
  if (!password) return text;

  const { subtle } = getCryptoProvider();
  const salt = getRandomBytes(SALT_BYTES);
  const iv = getRandomBytes(GCM_IV_BYTES);
  const key = await deriveAesGcmKey(password, salt);

  const encryptedBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encodeUtf8(text)
  );

  const ciphertext = new Uint8Array(encryptedBuffer);
  return `${V2_PREFIX}${bytesToHex(salt)}:${bytesToHex(iv)}:${bytesToHex(ciphertext)}`;
}

// Legacy v1 key derivation kept solely for backward-compatible decryption of pre-v2 notes.
function deriveLegacyKey(password) {
  const passwordBytes = encodeUtf8(password);
  const key = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    key[i] = i < passwordBytes.length ? passwordBytes[i] : i;
  }
  for (let i = 32; i < passwordBytes.length; i++) {
    key[i % 32] ^= passwordBytes[i];
  }
  return key;
}

function decryptLegacyV1(encryptedData, password) {
  const [ivHex, encryptedHex] = encryptedData.split(':');
  const key = deriveLegacyKey(password);
  const iv = aesjs.utils.hex.toBytes(ivHex);
  const encryptedBytes = aesjs.utils.hex.toBytes(encryptedHex);
  const aesCtr = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv));
  const decryptedBytes = aesCtr.decrypt(encryptedBytes);
  return aesjs.utils.utf8.fromBytes(decryptedBytes);
}

/**
 * Decrypts ciphertext produced by `encrypt()` (v2 AES-256-GCM) or legacy v1 AES-CTR notes.
 * Throws Error('DECRYPTION_FAILED') if password is incorrect or v2 ciphertext was tampered.
 */
export async function decrypt(encryptedData, password) {
  if (!password || typeof encryptedData !== 'string' || !encryptedData.includes(':')) {
    return encryptedData;
  }

  if (encryptedData.startsWith(V2_PREFIX)) {
    const payload = encryptedData.slice(V2_PREFIX.length);
    const parts = payload.split(':');
    if (parts.length !== 3) {
      throw new Error('DECRYPTION_FAILED');
    }

    const [saltHex, ivHex, ciphertextHex] = parts;
    const salt = hexToBytes(saltHex);
    const iv = hexToBytes(ivHex);
    const ciphertext = hexToBytes(ciphertextHex);

    if (salt.length !== SALT_BYTES || iv.length !== GCM_IV_BYTES || ciphertext.length === 0) {
      throw new Error('DECRYPTION_FAILED');
    }

    try {
      const { subtle } = getCryptoProvider();
      const key = await deriveAesGcmKey(password, salt);
      const decryptedBuffer = await subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        ciphertext
      );
      return decodeUtf8(new Uint8Array(decryptedBuffer));
    } catch (err) {
      throw new Error('DECRYPTION_FAILED');
    }
  }

  // Backward compatibility for legacy v1 notes
  return decryptLegacyV1(encryptedData, password);
}

export function isV2Ciphertext(data) {
  return typeof data === 'string' && data.startsWith(V2_PREFIX);
}
