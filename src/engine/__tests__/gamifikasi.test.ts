// T-514: gamifikasi lembut (PRD §11.11, DESIGN §19). Vitest — modul
// murni, tanggal sebagai string 'YYYY-MM-DD' lokal.
import { describe, expect, it } from 'vitest';
import {
  cekLencana,
  hitungXp,
  level,
  mingguIso,
  perbaruiStreak,
  xpUntukLevel,
  type KeadaanLencana,
  type KeadaanStreak,
} from '../gamifikasi';

const TOPIK_14 = [
  'konduksi_ekg',
  'sinus',
  'fibrilasi_atrium',
  'atrial_flutter',
  'svt',
  'pvc',
  'vt',
  'wpw',
  'long_qt',
  'brugada',
  'blok_av',
  'tanda_bahaya',
  'gaya_hidup',
  'bayes',
];

function lencanaDasar(): KeadaanLencana {
  return {
    artikelSelesai: 0,
    streak: 0,
    sesiKuis: 0,
    skorSempurna: false,
    penguasaan: {},
    ekgBenar: 0,
    kasusBenar: 0,
    artikelBayesSelesai: false,
    topikIds: TOPIK_14,
  };
}

describe('hitungXp (T-514, PRD §11.11)', () => {
  it('artikel selesai +20; jawaban benar pertama +10, ulang +4, salah +2', () => {
    expect(hitungXp({ jenis: 'artikel_selesai' })).toBe(20);
    expect(hitungXp({ jenis: 'jawaban_benar_pertama' })).toBe(10);
    expect(hitungXp({ jenis: 'jawaban_benar_ulang' })).toBe(4);
    expect(hitungXp({ jenis: 'jawaban_salah' })).toBe(2);
  });

  it('ujian/harian selesai +15; bonus streak +5 × min(streak, 5)', () => {
    expect(hitungXp({ jenis: 'ujian_selesai' })).toBe(15);
    expect(hitungXp({ jenis: 'harian_selesai' })).toBe(15);
    expect(hitungXp({ jenis: 'bonus_streak', streak: 1 })).toBe(5);
    expect(hitungXp({ jenis: 'bonus_streak', streak: 5 })).toBe(25);
    expect(hitungXp({ jenis: 'bonus_streak', streak: 9 })).toBe(25);
  });
});

describe('level (T-514)', () => {
  it('tes emas: level(49)=1, level(50)=2, level(200)=3, level(450)=4', () => {
    expect(level(0)).toBe(1);
    expect(level(49)).toBe(1);
    expect(level(50)).toBe(2);
    expect(level(199)).toBe(2);
    expect(level(200)).toBe(3);
    expect(level(449)).toBe(3);
    expect(level(450)).toBe(4);
    expect(level(800)).toBe(5);
  });

  it('xpUntukLevel = 50 × (level−1)²', () => {
    expect(xpUntukLevel(1)).toBe(0);
    expect(xpUntukLevel(2)).toBe(50);
    expect(xpUntukLevel(3)).toBe(200);
    expect(xpUntukLevel(4)).toBe(450);
    expect(xpUntukLevel(5)).toBe(800);
  });
});

describe('mingguIso (T-514)', () => {
  it('Kamis 2026-01-01 ⇒ 2026-W01; Rabu 2026-12-02 ⇒ 2026-W49', () => {
    expect(mingguIso('2026-01-01')).toBe('2026-W01');
    expect(mingguIso('2026-12-02')).toBe('2026-W49');
  });

  it('Senin 2025-12-29 ⇒ 2026-W01 (tahun ISO); Kamis 2026-12-31 ⇒ 2026-W53', () => {
    expect(mingguIso('2025-12-29')).toBe('2026-W01');
    expect(mingguIso('2026-12-31')).toBe('2026-W53');
  });
});

describe('perbaruiStreak (T-514, PRD §11.11)', () => {
  it('hari pertama ⇒ streak 1; hari yang sama tidak berubah', () => {
    const awal: KeadaanStreak = {
      streak: 0,
      streakTerpanjang: 0,
      hariAktifTerakhir: null,
      pembekuanMinggu: null,
    };
    const satu = perbaruiStreak(awal, '2026-12-02');
    expect(satu.streak).toBe(1);
    expect(satu.streakTerpanjang).toBe(1);
    expect(satu.hariAktifTerakhir).toBe('2026-12-02');
    expect(perbaruiStreak(satu, '2026-12-02')).toEqual(satu);
  });

  it('hari berikutnya ⇒ +1; streak terpanjang ikut', () => {
    const hasil = perbaruiStreak(
      { streak: 3, streakTerpanjang: 5, hariAktifTerakhir: '2026-12-01', pembekuanMinggu: null },
      '2026-12-02',
    );
    expect(hasil.streak).toBe(4);
    expect(hasil.streakTerpanjang).toBe(5);
  });

  it('satu hari kosong dimaafkan pembekuan 1×/pekan ISO (gap 2 hari)', () => {
    const hasil = perbaruiStreak(
      { streak: 4, streakTerpanjang: 4, hariAktifTerakhir: '2026-11-30', pembekuanMinggu: null },
      '2026-12-02',
    );
    expect(hasil.streak).toBe(5);
    expect(hasil.pembekuanMinggu).toBe('2026-W49');
  });

  it('pembekuan sudah dipakai minggu itu ⇒ reset ke 1', () => {
    const hasil = perbaruiStreak(
      {
        streak: 6,
        streakTerpanjang: 6,
        hariAktifTerakhir: '2026-11-30',
        pembekuanMinggu: '2026-W49',
      },
      '2026-12-02',
    );
    expect(hasil.streak).toBe(1);
  });

  it('gap > 2 hari ⇒ reset ke 1 (pembekuan hanya maafkan 1 hari)', () => {
    const hasil = perbaruiStreak(
      { streak: 9, streakTerpanjang: 9, hariAktifTerakhir: '2026-11-28', pembekuanMinggu: null },
      '2026-12-02',
    );
    expect(hasil.streak).toBe(1);
    expect(hasil.pembekuanMinggu).toBeNull();
  });
});

describe('cekLencana (T-514, PRD F.4)', () => {
  it('pembaca pertama (1 artikel), kutu buku (10 artikel)', () => {
    expect(cekLencana({ ...lencanaDasar(), artikelSelesai: 1 })).toContain('pembaca_pertama');
    expect(cekLencana({ ...lencanaDasar(), artikelSelesai: 9 })).not.toContain('kutu_buku');
    expect(cekLencana({ ...lencanaDasar(), artikelSelesai: 10 })).toContain('kutu_buku');
  });

  it('detak 7 / 30 dari streak', () => {
    expect(cekLencana({ ...lencanaDasar(), streak: 7 })).toContain('detak_7');
    expect(cekLencana({ ...lencanaDasar(), streak: 30 })).toContain('detak_30');
    expect(cekLencana({ ...lencanaDasar(), streak: 6 })).not.toContain('detak_7');
  });

  it('kuis perdana (1 sesi), skor sempurna (10/10)', () => {
    expect(cekLencana({ ...lencanaDasar(), sesiKuis: 1 })).toContain('kuis_perdana');
    expect(cekLencana({ ...lencanaDasar(), skorSempurna: true })).toContain('skor_sempurna');
    expect(cekLencana({ ...lencanaDasar(), skorSempurna: false })).not.toContain('skor_sempurna');
  });

  it('penguasa per topik (pL ≥ 0,85) + siaga darurat', () => {
    const hasil = cekLencana({
      ...lencanaDasar(),
      penguasaan: { sinus: 0.9, tanda_bahaya: 0.85, fibrilasi_atrium: 0.84 },
    });
    expect(hasil).toContain('penguasa_sinus');
    expect(hasil).toContain('penguasa_tanda_bahaya');
    expect(hasil).toContain('siaga_darurat');
    expect(hasil).not.toContain('penguasa_fibrilasi_atrium');
  });

  it('ahli EKG (20 ekg benar), detektif pasien (10 kasus benar)', () => {
    expect(cekLencana({ ...lencanaDasar(), ekgBenar: 20 })).toContain('ahli_ekg');
    expect(cekLencana({ ...lencanaDasar(), ekgBenar: 19 })).not.toContain('ahli_ekg');
    expect(cekLencana({ ...lencanaDasar(), kasusBenar: 10 })).toContain('detektif_pasien');
  });

  it('bayes sejati butuh artikel Bayes selesai + pL bayes ≥ 0,85', () => {
    expect(
      cekLencana({
        ...lencanaDasar(),
        artikelBayesSelesai: true,
        penguasaan: { bayes: 0.9 },
      }),
    ).toContain('bayes_sejati');
    expect(
      cekLencana({
        ...lencanaDasar(),
        artikelBayesSelesai: false,
        penguasaan: { bayes: 0.9 },
      }),
    ).not.toContain('bayes_sejati');
    expect(
      cekLencana({
        ...lencanaDasar(),
        artikelBayesSelesai: true,
        penguasaan: { bayes: 0.5 },
      }),
    ).not.toContain('bayes_sejati');
  });

  it('peta lengkap butuh semua 14 topik ≥ 0,85', () => {
    const semua = Object.fromEntries(TOPIK_14.map((t) => [t, 0.9]));
    expect(cekLencana({ ...lencanaDasar(), penguasaan: semua })).toContain('peta_lengkap');
    const kurangSatu = { ...semua, brugada: 0.8 };
    expect(cekLencana({ ...lencanaDasar(), penguasaan: kurangSatu })).not.toContain('peta_lengkap');
  });

  it('tanpa syarat ⇒ tidak ada lencana; tanpa duplikat', () => {
    expect(cekLencana(lencanaDasar())).toEqual([]);
    const hasil = cekLencana({
      ...lencanaDasar(),
      artikelSelesai: 10,
      streak: 30,
      sesiKuis: 2,
      skorSempurna: true,
    });
    expect(new Set(hasil).size).toBe(hasil.length);
  });
});
