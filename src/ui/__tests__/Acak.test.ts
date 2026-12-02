// B22: jalur native acakByte — di Jest, require() jalan dan mock
// berlaku (di Vitest require tidak ada; lihat acak.test.ts).
// Pola: resetModules + doMock + require per tes (memo modul segar).
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

beforeEach(() => {
  jest.resetModules();
});

describe('acakByte (jalur native)', () => {
  it('expo-crypto ada ⇒ byte native', () => {
    jest.doMock('expo-crypto', () => ({
      getRandomBytes: (n: number) => new Uint8Array(n).fill(7),
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { acakByte } = require('../../lib/acak') as {
      acakByte: (n: number) => Uint8Array;
    };
    expect(acakByte(4)).toEqual(new Uint8Array([7, 7, 7, 7]));
  });

  it("expo-crypto melempar saat require ⇒ fallback tetap kembalikan n byte", () => {
    jest.doMock('expo-crypto', () => {
      throw new Error("Cannot find native module 'ExpoCrypto'");
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { acakByte } = require('../../lib/acak') as {
      acakByte: (n: number) => Uint8Array;
    };
    const a = acakByte(12);
    expect(a).toBeInstanceOf(Uint8Array);
    expect(a.length).toBe(12);
    const b = acakByte(12);
    expect(b.length).toBe(12);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });
});
