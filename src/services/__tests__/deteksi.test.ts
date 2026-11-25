// T-106: DeteksiService.hitung = infer + red flag, memoized per bukti.
// Acuan: docs/superpowers/plans/2026-11-25-fase-1-deteksi-inti.md (T-106).
import { infer } from '../../engine/bayes';
import { evaluasiRedFlag } from '../../engine/redflag';
import { KB } from '../../knowledge/seed';
import { DeteksiService } from '../deteksi';

describe('DeteksiService.hitung', () => {
  it('hasil sama dengan infer + redflag manual (G01)', () => {
    const bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    const r = DeteksiService.hitung(bukti);
    expect(r.hasil).toEqual(infer(KB, bukti));
    expect(r.flags).toEqual(evaluasiRedFlag(KB, bukti, r.hasil));
    expect(r.hasil.daftar[0].id).toBe('fibrilasi_atrium');
  });
  it('memoized: bukti sama (isi) mengembalikan objek yang sama', () => {
    const a = DeteksiService.hitung({ bpm: 'lebih_100' });
    const b = DeteksiService.hitung({ bpm: 'lebih_100' });
    expect(b).toBe(a);
  });
  it('bukti beda menghitung ulang', () => {
    const a = DeteksiService.hitung({ bpm: 'lebih_100' });
    const b = DeteksiService.hitung({ bpm: 'kurang_60' });
    expect(b).not.toBe(a);
    expect(b.hasil.daftar[0].id).not.toBe(a.hasil.daftar[0].id);
  });
});
