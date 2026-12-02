// B13: batas waktu muat DB — janji yang menggantung tidak boleh membekukan layar.
import { describe, expect, it } from 'vitest';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../batasWaktu';

describe('denganBatasWaktu (B13)', () => {
  it('BATAS_MUAT_MS = 10000 (DEC-83: jaring pengaman — muat DB di HP Alvin ~5 dtk)', () => {
    expect(BATAS_MUAT_MS).toBe(10000);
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
