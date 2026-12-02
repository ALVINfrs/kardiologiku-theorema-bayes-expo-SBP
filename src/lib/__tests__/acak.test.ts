// B22: acakByte tidak boleh melempar bila expo-crypto hilang —
// fallback JS (WebCrypto/Math.random) tetap kembalikan n byte.
// CATATAN Vitest: di Vitest (ESM) `require` tidak ada, jadi jalur
// native TIDAK BISA dites di sini — jalur native dites di Jest
// (src/ui/__tests__/Acak.test.ts) yang require-nya jalan + mock
// berlaku. Di sini yang dites: sifat amannya (tanpa throw, n byte).
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('acakByte', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('expo-crypto tidak tersedia ⇒ fallback tetap kembalikan n byte', async () => {
    const { acakByte } = await import('../acak');
    const a = acakByte(12);
    expect(a).toBeInstanceOf(Uint8Array);
    expect(a.length).toBe(12);
    const b = acakByte(12);
    expect(b.length).toBe(12);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });
});
