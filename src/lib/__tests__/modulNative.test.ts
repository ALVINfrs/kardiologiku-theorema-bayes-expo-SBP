// B22: muatModul — importir yang menolak ⇒ null + warn, bukan throw
// (modul native yang hilang di Expo Go tidak boleh me-redbox app).
import { describe, expect, it, vi } from 'vitest';
import { muatModul } from '../modulNative';

describe('muatModul', () => {
  it('importir berhasil ⇒ kembalikan modul', async () => {
    await expect(
      muatModul('uji', async () => ({ a: 1 })),
    ).resolves.toEqual({ a: 1 });
  });

  it('importir menolak ⇒ null (bukan throw)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(
      muatModul('uji', async () => {
        throw new Error('hilang');
      }),
    ).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
