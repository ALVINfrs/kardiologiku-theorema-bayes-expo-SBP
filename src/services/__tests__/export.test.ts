// T-305: Ekspor PDF (PRD §11.7) — builder HTML murni + nama file +
// eksporPdf (print + share).
// Vitest: modul Expo di-mock dengan vi.mock (pola T-202 — impor statis +
// mock di tes) agar impor `export.ts` tidak memuat modul Expo asli di Node.
import { describe, expect, it, vi } from 'vitest';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { DeteksiService } from '../../services/deteksi';
import { buatHtmlPdf, eksporPdf, namaFilePdf } from '../export';
import {
  DISCLAIMER_LONG,
  MODE_AWAM_LABEL,
  PDF_JUDUL,
  PDF_TAMU,
} from '../../content/strings';
import { formatTanggal } from '../../lib/format';

const G01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true } as const;
const TANGGAL = new Date(2026, 10, 25, 14, 30);

vi.mock('expo-print', () => ({
  printToFileAsync: vi.fn(async () => ({
    uri: 'file:///tmp/kardiologiku.pdf',
    base64: 'JVBERi0xLjQK',
  })),
}));

vi.mock('expo-sharing', () => ({
  shareAsync: vi.fn(async () => undefined),
}));

// File hasil print hidup di cache mentah aplikasi (cacheDir/Print) —
// di Expo Go expo-sharing tidak boleh membacanya (T-305 follow-up:
// "Not allowed to read file under given URL"). DEC-58 memindah berkas
// ke Paths.document — ternyata FileSystemFile.move DITOLAK di Expo Go
// ("Missing 'READ' permission") karena membaca sumber di cacheDir/Print
// juga di luar lingkup experience (log Metro 25 Nov 2026, DEC-59).
// Karena itu eksporPdf TIDAK membaca berkas print sama sekali: ia minta
// base64 dari print, lalu menulis ulang ke dokumen experience.
// Mock meniru API baru expo-file-system: File punya uri + write,
// Paths.document direktori dokumen experience.
const mockTulis = vi.fn(async () => undefined);
const mockTulisan: { uri: string; isi: string; encoding?: string }[] = [];

vi.mock('expo-file-system', () => {
  class Berkas {
    uri: string;
    constructor(...bagian: unknown[]) {
      const teks = bagian.map((b) =>
        typeof b === 'string' ? b : (b as { uri: string }).uri,
      );
      this.uri = teks
        .map((t, i) => (i === 0 ? t.replace(/\/+$/, '') : t.replace(/^\/+|\/+$/g, '')))
        .join('/');
    }
    async write(isi: string, opsi?: { encoding?: string }): Promise<void> {
      mockTulisan.push({ uri: this.uri, isi, encoding: opsi?.encoding });
      await mockTulis();
    }
  }
  return { File: Berkas, Paths: { document: { uri: 'file:///document/' } } };
});

describe('ekspor PDF (T-305)', () => {
  it('HTML memuat SEMUA bagian §11.7', () => {
    const deteksi = DeteksiService.hitung({ ...G01 });
    const html = buatHtmlPdf({
      hasil: deteksi,
      bukti: { ...G01 },
      mode: 'awam',
      namaPengguna: 'Alvin',
      tanggal: TANGGAL,
    });
    // Judul, tanggal, nama, mode.
    expect(html).toContain(PDF_JUDUL);
    expect(html).toContain(formatTanggal(TANGGAL));
    expect(html).toContain('14:30');
    expect(html).toContain('Alvin');
    expect(html).toContain(MODE_AWAM_LABEL);
    // Tabel jawaban: pertanyaan → jawaban.
    expect(html).toContain('Berapa kira-kira denyut jantung (nadi) per menit?');
    expect(html).toContain('Lebih dari 100');
    expect(html).toContain('Tidak beraturan');
    // Top 3 + persentase.
    expect(html).toContain('Fibrilasi Atrium');
    expect(html).toContain('81,9%');
    // Tanda bahaya + saran.
    expect(html).toContain(deteksi.flags[0].judul);
    expect(html).toContain('Segera periksakan ke dokter untuk EKG dan penilaian risiko stroke.');
    // Status data + versi KB.
    expect(html).toContain('estimasi');
    expect(html).toContain('0.1.0');
    // Disclaimer panjang + referensi (acuan hipotesis teratas).
    expect(html).toContain(DISCLAIMER_LONG);
    expect(html).toContain('Hindricks G, et al. 2020 ESC Guidelines');
  });

  it('namaFilePdf berformat kardiologiku-YYYYMMDD-HHmm.pdf', () => {
    expect(namaFilePdf(new Date(2026, 10, 25, 14, 30))).toBe(
      'kardiologiku-20261125-1430.pdf',
    );
    expect(namaFilePdf(new Date(2026, 0, 5, 9, 5))).toBe('kardiologiku-20260105-0905.pdf');
  });

  it('pengguna tanpa nama ⇒ fallback Tamu, bukan crash', () => {
    const deteksi = DeteksiService.hitung({ ...G01 });
    const html = buatHtmlPdf({
      hasil: deteksi,
      bukti: { ...G01 },
      mode: 'awam',
      namaPengguna: undefined,
      tanggal: TANGGAL,
    });
    expect(html).toContain(PDF_TAMU);
  });

  it('teks pengguna diloloskan (escape) — bukan HTML mentah', () => {
    const deteksi = DeteksiService.hitung({ ...G01 });
    const html = buatHtmlPdf({
      hasil: deteksi,
      bukti: { ...G01 },
      mode: 'awam',
      namaPengguna: '<b>Alvin</b>',
      tanggal: TANGGAL,
    });
    expect(html).toContain('&lt;b&gt;Alvin&lt;/b&gt;');
    expect(html).not.toContain('<b>Alvin</b>');
  });

  it('eksporPdf: print (base64), tulis ke dokumen experience, lalu share dari sana (nama file PRD)', async () => {
    mockTulisan.length = 0;
    const deteksi = DeteksiService.hitung({ ...G01 });
    await eksporPdf({
      hasil: deteksi,
      bukti: { ...G01 },
      mode: 'awam',
      namaPengguna: 'Alvin',
      tanggal: TANGGAL,
    });
    expect(vi.mocked(Print.printToFileAsync)).toHaveBeenCalledWith(
      expect.objectContaining({
        html: expect.stringContaining('Fibrilasi Atrium'),
        base64: true,
      }),
    );
    // Berkas hasil print TIDAK dibaca/dipindah — base64-nya ditulis ulang
    // ke dokumen experience dengan nama file PRD.
    expect(mockTulisan).toEqual([
      {
        uri: 'file:///document/kardiologiku-20261125-1430.pdf',
        isi: 'JVBERi0xLjQK',
        encoding: 'base64',
      },
    ]);
    expect(vi.mocked(Sharing.shareAsync)).toHaveBeenCalledWith(
      'file:///document/kardiologiku-20261125-1430.pdf',
      expect.objectContaining({
        mimeType: 'application/pdf',
        dialogTitle: 'kardiologiku-20261125-1430.pdf',
      }),
    );
  });

  it('eksporPdf: gagal tulis ⇒ menolak (UI menampilkan pesan galat)', async () => {
    mockTulis.mockRejectedValueOnce(new Error('gagal tulis'));
    const deteksi = DeteksiService.hitung({ ...G01 });
    await expect(
      eksporPdf({
        hasil: deteksi,
        bukti: { ...G01 },
        mode: 'awam',
        namaPengguna: 'Alvin',
        tanggal: TANGGAL,
      }),
    ).rejects.toThrow('gagal tulis');
    expect(vi.mocked(Sharing.shareAsync)).not.toHaveBeenCalled();
  });

  it('eksporPdf: print tanpa base64 ⇒ menolak (jangan tulis undefined)', async () => {
    vi.mocked(Print.printToFileAsync).mockResolvedValueOnce({
      uri: 'file:///tmp/kardiologiku.pdf',
    } as never);
    const deteksi = DeteksiService.hitung({ ...G01 });
    await expect(
      eksporPdf({
        hasil: deteksi,
        bukti: { ...G01 },
        mode: 'awam',
        namaPengguna: 'Alvin',
        tanggal: TANGGAL,
      }),
    ).rejects.toThrow('base64');
    expect(vi.mocked(Sharing.shareAsync)).not.toHaveBeenCalled();
  });
});
