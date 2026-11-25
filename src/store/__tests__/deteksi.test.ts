// T-106: store deteksi (zustand murni, tanpa react/expo agar bisa dites Vitest).
// Acuan: docs/superpowers/plans/2026-11-25-fase-1-deteksi-inti.md (T-106).
// Catatan rencana: hasil awal store = hitung({}) (prior), bukan undefined.
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../deteksi';

const segar = () =>
  useDeteksi.setState({ mode: 'awam', langkah: 0, bukti: {}, hasil: DeteksiService.hitung({}) });

describe('store deteksi', () => {
  it('pindah ke awam menghapus bukti ekg', () => {
    segar();
    useDeteksi.getState().setMode('lanjutan');
    useDeteksi.getState().setBukti('qrs', 'lebar');
    useDeteksi.getState().setBukti('berdebar', true);
    useDeteksi.getState().setMode('awam');
    expect(useDeteksi.getState().bukti).toEqual({ berdebar: true });
  });
  it('hasil otomatis diperbarui saat bukti berubah', () => {
    segar();
    useDeteksi.getState().setBukti('bpm', 'lebih_100');
    expect(useDeteksi.getState().hasil.hasil.daftar[0].id).toBe('sinus_takikardia');
  });
  it('reset mengosongkan bukti dan langkah', () => {
    segar();
    useDeteksi.getState().setBukti('bpm', 'lebih_100');
    useDeteksi.getState().setLangkah(2);
    useDeteksi.getState().reset();
    expect(useDeteksi.getState().bukti).toEqual({});
    expect(useDeteksi.getState().langkah).toBe(0);
  });
});
