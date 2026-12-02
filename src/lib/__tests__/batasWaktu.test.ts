// B13: batas waktu muat DB — janji yang menggantung tidak boleh membekukan layar.
import { describe, expect, it } from 'vitest';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../batasWaktu';

describe('denganBatasWaktu (B13)', () => {
  it('BATAS_MUAT_MS = 5000 (standar loading ≤5 detik)', () => {
    expect(BATAS_MUAT_MS).toBe(5000);
  });

  it('janji cepat → nilainya', async () => {
    await expect(denganBatasWaktu(Promise.resolve(7), 100)).resolves.toBe(7);
  });

  it('janji menggantung → menolak sesudah batas', async () => {
    await expect(
      denganBatasWaktu(new Promise<never>(() => {}), 20),
    ).rejects.toThrow('batas-waktu');
  });

  it('janji menolak cepat → penolakannya diteruskan', async () => {
    await expect(
      denganBatasWaktu(Promise.reject(new Error('rusak')), 100),
    ).rejects.toThrow('rusak');
  });
});
