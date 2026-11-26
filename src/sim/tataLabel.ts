// T-427: tata letak label 3D — murni (port algoritma mockup index.html).
// Mockup: label didorong menjauhi pusat jantung + offset tetap per label
// jalur (PATH_OFF), lalu sapuan anti-tabrakan, dijepit di dalam panggung,
// digeser keluar zona tombol zoom kanan-bawah, dan diberi garis penunjuk
// bila tergeser > 22 px dari jangkarnya. Beda dengan mockup: mockup
// memisah vertikal SEMUA label (boros tinggi — panggungnya 470 px);
// panggung app cuma 320 px, jadi tabrakan dicek 2D (dua chip yang x-nya
// tidak bersinggungan boleh bertumpuk vertikal) — kalau tidak, 9 label
// set Realistis pun tidak muat.

export interface LabelTataMasuk {
  id: string;
  teks: string;
  // Posisi jangkar dalam persen (keluaran labelPos: 0..100).
  x: number;
  y: number;
  // Label jalur listrik selalu lolos batas jumlah (prio 0, ala mockup).
  jalur: boolean;
  // Asal label — dipertahankan ke keluaran (awalan testID chip).
  jenis: 'bagian' | 'pahatan' | 'jalur';
}

export interface LabelTata {
  id: string;
  teks: string;
  jenis: 'bagian' | 'pahatan' | 'jalur';
  // Jangkar (px) dan pusat chip akhir (px).
  ax: number;
  ay: number;
  lx: number;
  ly: number;
  w: number;
  h: number;
  // Tergerser > 22 px dari jangkar ⇒ gambar garis penunjuk + titik emas.
  garis: boolean;
}

// Batas jumlah chip (mockup MAXL) — label jalur selalu lolos.
export const MAKS_LABEL = 11;
export const TINGGI_CHIP = 28;
const JARAK_GARIS_MIN_PX = 22;
const CELAH_PX = 6;
const MARGIN_TEPI_PX = 4;
// Zona tombol zoom kanan-bawah (mockup: dua tombol 48 px bertumpuk).
const ZONA_ZOOM_KANAN_PX = 62;
const ZONA_ZOOM_ATAS_PX = 118;
const ZONA_ZOOM_GESER_PX = 68;

// Offset tetap per label jalur (mockup PATH_OFF, px pada panggung 470 px)
// — diskalakan ke lebar panggung app.
const OFFSET_JALUR: Record<string, [number, number]> = {
  'Nodus SA': [-54, -18],
  'Nodus AV': [-82, -6],
  'Berkas His': [84, 0],
  'Cabang berkas': [-84, 10],
  'Serabut Purkinje': [70, 14],
  'Jalur Kent': [74, -8],
};

// Perkiraan lebar chip: 6 px/karakter + dot/gap/padding/border —
// dibatasi 44% lebar panggung (mockup max-width 44vw + ellipsis).
function lebarChip(teks: string, lebarPanggung: number): number {
  return Math.min(lebarPanggung * 0.44, teks.length * 6 + 34);
}

function bersinggungan(
  a: { lx: number; ly: number; w: number; h: number },
  b: { lx: number; ly: number; w: number; h: number },
): boolean {
  return (
    Math.abs(a.lx - b.lx) < (a.w + b.w) / 2 + MARGIN_TEPI_PX &&
    Math.abs(a.ly - b.ly) < (a.h + b.h) / 2 + MARGIN_TEPI_PX
  );
}

export function tataLabel(
  masuk: LabelTataMasuk[],
  lebar: number,
  tinggi: number,
): LabelTata[] {
  // Batas jumlah: jalur lolos, bagian dibuang dari akhir daftar.
  let daftar = masuk;
  if (masuk.length > MAKS_LABEL) {
    const jalur = masuk.filter((m) => m.jalur);
    const bagian = masuk.filter((m) => !m.jalur);
    daftar = [...jalur, ...bagian.slice(0, MAKS_LABEL - jalur.length)];
  }
  const skala = Math.min(1, lebar / 470);
  const ccx = lebar / 2;
  const ccy = tinggi / 2;
  const atas = TINGGI_CHIP / 2 + MARGIN_TEPI_PX;
  const bawah = tinggi - MARGIN_TEPI_PX - TINGGI_CHIP / 2;

  const items: LabelTata[] = daftar.map((m) => {
    const w = lebarChip(m.teks, lebar);
    const h = TINGGI_CHIP;
    const ax = (m.x / 100) * lebar;
    const ay = (m.y / 100) * tinggi;
    // Posisi ingin: menjauhi pusat 30 px, atau menyamping 64 px bila
    // jangkar nyaris di pusat; ditambah offset tetap label jalur.
    let lx = ax;
    let ly = ay;
    const dx = ax - ccx;
    const dy = ay - ccy;
    const dl = Math.hypot(dx, dy);
    if (dl > 20) {
      lx += (dx / dl) * 30 * skala;
      ly += (dy / dl) * 30 * skala;
    } else {
      lx += (ax < ccx ? -64 : 64) * skala;
    }
    const off = OFFSET_JALUR[m.teks];
    if (off) {
      lx += off[0] * skala;
      ly += off[1] * skala;
    }
    return { id: m.id, teks: m.teks, jenis: m.jenis, ax, ay, lx, ly, w, h, garis: false };
  });

  // Jepit x + keluar dari zona tombol zoom SEBELUM anti-tabrakan —
  // penyelesai harus melihat posisi akhir, kalau tidak geseran zoom
  // (yang terjadi belakangan) menciptakan tabrakan baru (kasus
  // Ventrikel kiri vs Ventrikel kanan di screenshot 26 Nov 12:34 WIB).
  for (const it of items) {
    it.lx = Math.max(
      it.w / 2 + MARGIN_TEPI_PX,
      Math.min(lebar - it.w / 2 - MARGIN_TEPI_PX, it.lx),
    );
    if (
      it.lx + it.w / 2 > lebar - ZONA_ZOOM_KANAN_PX &&
      it.ly + it.h / 2 > tinggi - ZONA_ZOOM_ATAS_PX
    ) {
      it.lx = Math.max(it.w / 2 + MARGIN_TEPI_PX, lebar - ZONA_ZOOM_GESER_PX - it.w / 2);
    }
    it.ly = Math.max(atas, Math.min(bawah, it.ly));
  }

  // Anti-tabrakan 2D: urutkan menurut tinggi inginnya, geser ke bawah
  // sampai tidak menyinggung chip yang sudah diletakkan; bila mentok
  // bawah, coba ke atas. Bila tumpukan melewati bawah, geser semua ke
  // atas (bila atas masih muat).
  const urut = [...items].sort((a, b) => a.ly - b.ly);
  const sudah: LabelTata[] = [];
  for (const it of urut) {
    let guard = 0;
    let bentrok = sudah.find((s) => bersinggungan(it, s));
    while (bentrok && guard++ < 20) {
      const bawahBaru = bentrok.ly + bentrok.h / 2 + CELAH_PX + it.h / 2;
      if (bawahBaru <= bawah) {
        it.ly = bawahBaru;
      } else {
        const atasBaru = bentrok.ly - bentrok.h / 2 - CELAH_PX - it.h / 2;
        if (atasBaru >= atas) it.ly = atasBaru;
        else break;
      }
      bentrok = sudah.find((s) => bersinggungan(it, s));
    }
    sudah.push(it);
  }
  const maksBawah = Math.max(...items.map((it) => it.ly + it.h / 2));
  if (maksBawah > tinggi - MARGIN_TEPI_PX) {
    const geser = maksBawah - (tinggi - MARGIN_TEPI_PX);
    const minAtas = Math.min(...items.map((it) => it.ly - it.h / 2));
    if (minAtas - geser >= MARGIN_TEPI_PX) {
      for (const it of items) it.ly -= geser;
    }
  }
  for (const it of items) {
    it.garis = Math.hypot(it.lx - it.ax, it.ly - it.ay) > JARAK_GARIS_MIN_PX;
  }
  // Kembalikan urutan masuk (urutan gambar stabil).
  const urutan = new Map(daftar.map((m, i) => [m.id, i]));
  return items.sort((a, b) => (urutan.get(a.id) ?? 0) - (urutan.get(b.id) ?? 0));
}
