// Tes hashing kata sandi (T-202). Vitest, Node — modul ini murni JS
// (@noble/hashes), tanpa import expo-* (lihat rencana Fase 2).
import { describe, expect, it } from 'vitest';
import {
  bandingkanWaktuKonstan,
  dariHex,
  hashSandi,
  keHex,
  verifikasiSandi,
} from '../kataSandi';

describe('kataSandi', () => {
  it('hash/verify round-trip: sandi benar lolos, salah gagal', async () => {
    const salt = new Uint8Array(16).fill(7);
    const hash = await hashSandi('Rahasia123', salt);
    expect(await verifikasiSandi('Rahasia123', keHex(salt), hash)).toBe(true);
    expect(await verifikasiSandi('Rahasia124', keHex(salt), hash)).toBe(false);
    expect(await verifikasiSandi('rahasia123', keHex(salt), hash)).toBe(false);
  });

  it('salt unik: sandi sama + salt beda menghasilkan hash beda', async () => {
    const hash1 = await hashSandi('Sama1234', new Uint8Array(16).fill(1));
    const hash2 = await hashSandi('Sama1234', new Uint8Array(16).fill(2));
    expect(hash1).not.toBe(hash2);
  });

  it('hash berupa hex 64 karakter (dkLen 32 byte)', async () => {
    const hash = await hashSandi('Rahasia123', new Uint8Array(16).fill(3));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('keHex/dariHex round-trip', () => {
    const bytes = new Uint8Array([0, 15, 255, 128, 42]);
    expect(dariHex(keHex(bytes))).toEqual(bytes);
    expect(keHex(bytes)).toBe('000fff802a');
  });

  it('bandingkanWaktuKonstan: sama true, beda satu byte false, panjang beda false', () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    expect(bandingkanWaktuKonstan(a, new Uint8Array([1, 2, 3, 4]))).toBe(true);
    expect(bandingkanWaktuKonstan(a, new Uint8Array([1, 2, 3, 5]))).toBe(false);
    expect(bandingkanWaktuKonstan(a, new Uint8Array([1, 2, 3]))).toBe(false);
    expect(bandingkanWaktuKonstan(a, new Uint8Array([1, 2, 3, 4, 5]))).toBe(false);
  });
});

describe('hashSandi chunked (B14)', () => {
  it('hashSandi chunked == pbkdf2 noble langsung', async () => {
    const { pbkdf2 } = await import('@noble/hashes/pbkdf2.js');
    const { sha256 } = await import('@noble/hashes/sha2.js');
    const salt = new Uint8Array(16).fill(11);
    const langsung = keHex(
      pbkdf2(sha256, 'Rahasia123', salt, { c: 100000, dkLen: 32 }),
    );
    expect(await hashSandi('Rahasia123', salt)).toBe(langsung);
  });

  it('onKemajuan dipanggil naik dan berakhir 1', async () => {
    const nilai: number[] = [];
    await hashSandi('Rahasia123', new Uint8Array(16).fill(7), (p) => {
      nilai.push(p);
    });
    expect(nilai.length).toBeGreaterThan(0);
    expect(nilai[nilai.length - 1]).toBe(1);
    for (let i = 1; i < nilai.length; i += 1) {
      expect(nilai[i]).toBeGreaterThanOrEqual(nilai[i - 1]);
    }
  });
});
