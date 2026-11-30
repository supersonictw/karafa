import aesjs from 'aes-js';
import { encrypt, decrypt, isV2Ciphertext } from '@/utils/crypto.js';

describe('Crypto Utils', () => {
  it('encrypts and decrypts correctly using v2 AES-256-GCM', async () => {
    const text = 'Secret Message — 機密筆記 🔐';
    const password = 'strong-password-123';

    const encrypted = await encrypt(text, password);
    expect(encrypted).not.toBe(text);
    expect(isV2Ciphertext(encrypted)).toBe(true);

    const decrypted = await decrypt(encrypted, password);
    expect(decrypted).toBe(text);
  });

  it('rejects decryption with wrong password (authenticated encryption)', async () => {
    const text = 'Secret Message';
    const encrypted = await encrypt(text, 'correct-password');

    await expect(decrypt(encrypted, 'wrong-password')).rejects.toThrow('DECRYPTION_FAILED');
  });

  it('rejects tampered ciphertext', async () => {
    const encrypted = await encrypt('Integrity check', 'password123');
    const lastChar = encrypted.slice(-1);
    const tampered = encrypted.slice(0, -1) + (lastChar === 'a' ? 'b' : 'a');

    await expect(decrypt(tampered, 'password123')).rejects.toThrow('DECRYPTION_FAILED');
  });

  it('maintains backward compatibility with legacy v1 AES-CTR notes', async () => {
    const text = 'Legacy note content';
    const password = 'oldpassword';
    const iv = new Uint8Array(16).fill(7);
    const { TextEncoder } = require('util');
    const passwordBytes = new TextEncoder().encode(password);
    const key = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      key[i] = i < passwordBytes.length ? passwordBytes[i] : i;
    }
    const aesCtr = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv));
    const encryptedBytes = aesCtr.encrypt(aesjs.utils.utf8.toBytes(text));
    const legacyPayload = `${aesjs.utils.hex.fromBytes(iv)}:${aesjs.utils.hex.fromBytes(encryptedBytes)}`;

    expect(isV2Ciphertext(legacyPayload)).toBe(false);
    const decrypted = await decrypt(legacyPayload, password);
    expect(decrypted).toBe(text);
  });
});
