// T-103: KbRepository.muat() deep-equal seed; SetelanRepository baca/tulis.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { seedKbIfNeeded } from '../seed';
import { KbRepository } from '../repositories/kb';
import { SetelanRepository } from '../repositories/setelan';
import { KB } from '../../knowledge/seed';

describe('KbRepository.muat()', () => {
  it('deep-equal dengan seed', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const kb = await new KbRepository(executor).muat();
    expect(kb).toEqual(KB);
    tutup();
  });
});

describe('SetelanRepository', () => {
  it('baca/tulis lolos', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new SetelanRepository(executor);
    expect(await repo.baca('tema')).toBeNull();
    await repo.tulis('tema', 'gelap');
    expect(await repo.baca('tema')).toBe('gelap');
    await repo.tulis('tema', 'terang');
    expect(await repo.baca('tema')).toBe('terang');
    tutup();
  });
});
