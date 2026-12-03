// T-604 Task 4: tes ekspor diagram Mermaid (PRD → docs/diagram/*.svg).
// 17 diagram dari PRD; tiap berkas harus ada dan tidak kosong.
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIAGRAM: string[] = [
  '01-arsitektur.svg',
  '02-peta-navigasi.svg',
  '03-alur-deteksi.svg',
  '04-sequence-inferensi.svg',
  '05-sequence-login-admin.svg',
  '06-sequence-pakar-ubah-kb.svg',
  '07-use-case.svg',
  '08-class-pengetahuan-engine.svg',
  '09-class-aplikasi-data.svg',
  '10-class-simulasi.svg',
  '11-model-belajar-kuis-gamifikasi.svg',
  '12-erd.svg',
  '13-erd-migrasi-2.svg',
  '14-gamifikasi.svg',
  '15-graf-konduksi.svg',
  '16-state-pemutar-simulasi.svg',
  '17-state-wizard.svg',
];

describe('diagram T-604', () => {
  it('17 berkas SVG terekspor dan tidak kosong', () => {
    const hilang: string[] = [];
    const kosong: string[] = [];
    for (const nama of DIAGRAM) {
      const lokasi = join(
        fileURLToPath(new URL('.', import.meta.url)),
        '..',
        '..',
        'docs',
        'diagram',
        nama,
      );
      if (!existsSync(lokasi)) {
        hilang.push(nama);
      } else if (statSync(lokasi).size === 0) {
        kosong.push(nama);
      }
    }
    expect({ hilang, kosong }).toEqual({ hilang: [], kosong: [] });
  });
});
