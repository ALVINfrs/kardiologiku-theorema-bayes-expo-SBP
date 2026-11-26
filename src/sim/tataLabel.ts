// T-427: tata letak label 3D — murni (port algoritma mockup index.html).
// T-431: jangkar kini PROYEKSI 3D→2D (bukan persen statis), dan
// anti-tabrakan kini SAPUAN VERTIKAL ala mockup (bukan resolusi 2D
// T-427 — resolusi 2D menumpuk label di tengah jantung, persis yang
// dikeluhkan Alvin 26 Nov 13:30 WIB). Sapuan vertikal memaksa semua
// chip tersebar sepanjang tinggi panggung (kiri/kanan jantung), dengan
// garis penunjuk ke jangkarnya — tampilan mockup.
// Mockup: label didorong menjauhi pusat jantung + offset tetap per label
// jalur (PATH_OFF), lalu sapuan anti-tabrakan, dijepit di dalam panggung,
// digeser keluar zona tombol zoom kanan-bawah, dan diberi garis penunjuk
// bila tergeser > 22 px dari jangkarnya.
// Beda dengan mockup (dicatat): TOP sapuan mockup = 52 (lencana atas
// "Ketuk bagian jantung") — app tidak punya lencana itu, jadi TOP = 4;
// chip app 24 px (bukan 28) supaya 11 label muat di panggung 320 px
// (11×24 + 10×2 = 284 ≤ 286 rentang tengah); hitSlop 12 menjaga
// target sentuh 48 dp (DoD).

export interface LabelTataMasuk {
  id: string;
  teks: string;
  // Posisi jangkar — DUA bentuk (T-431): proyeksi px (ax/ay) bila sudah
  // dihitung dari kamera 3D; bila tidak ada, persen (x/y, keluaran
  // labelPersen lama) sebagai first paint sebelum proyeksi pertama.
  x: number;
  y: number;
  ax?: number;
  ay?: number;
  // Label jalur listrik selalu lolos batas jumlah (prio 0, ala mockup).
  jalur: boolean;
  // Asal label — dipertahankan ke keluaran (awalan testID chip).
  jenis: 'bagian' | 'pahatan' | 'jalur';
  // Aturan menghadap mockup (hanya non-jalur): sembunyi bila jangkar
  // di sisi belakang jantung; redup (opacity 0.55) bila nyaris belakang.
  sembunyi?: boolean;
  redup?: boolean;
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
  // Opacity chip (1 penuh, 0.55 bila redup — aturan menghadap mockup).
  opacity: number;
}

// Batas jumlah chip (mockup MAXL) — label jalur selalu lolos.
export const MAKS_LABEL = 11;
// Tinggi chip (px) — cocok dengan gaya chip (paddingVertical 4 +
// teks 10.5 + border); 11 label muat di panggung 320 px.
export const TINGGI_CHIP = 24;
const JARAK_GARIS_MIN_PX = 22;
const CELAH_MIN_PX = 2;
const CELAH_MAKS_PX = 6;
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

export function tataLabel(
  masuk: LabelTataMasuk[],
  lebar: number,
  tinggi: number,
  pusat?: { x: number; y: number },
): LabelTata[] {
  // Batas jumlah: jalur lolos, bagian dibuang dari akhir daftar.
  let daftar = masuk;
  if (masuk.length > MAKS_LABEL) {
    const jalur = masuk.filter((m) => m.jalur);
    const bagian = masuk.filter((m) => !m.jalur);
    daftar = [...jalur, ...bagian.slice(0, MAKS_LABEL - jalur.length)];
  }
  // Label yang jangkarnya di sisi belakang jantung tidak digambar
  // (mockup: display none) — tetap dihitung urutannya? Tidak: dibuang
  // sebelum tata letak supaya tidak makan tempat di sapuan.
  daftar = daftar.filter((m) => !m.sembunyi);
  const skala = Math.min(1, lebar / 470);
  const ccx = pusat?.x ?? lebar / 2;
  const ccy = pusat?.y ?? tinggi / 2;
  const atas = TINGGI_CHIP / 2 + MARGIN_TEPI_PX;
  const bawah = tinggi - MARGIN_TEPI_PX - TINGGI_CHIP / 2;

  const items: LabelTata[] = daftar.map((m) => {
    const w = lebarChip(m.teks, lebar);
    const h = TINGGI_CHIP;
    const ax = m.ax ?? (m.x / 100) * lebar;
    const ay = m.ay ?? (m.y / 100) * tinggi;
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
    return {
      id: m.id,
      teks: m.teks,
      jenis: m.jenis,
      ax,
      ay,
      lx,
      ly,
      w,
      h,
      garis: false,
      opacity: m.redup ? 0.55 : 1,
    };
  });

  // Jepit x + keluar dari zona tombol zoom SEBELUM sapuan —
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

  // Sapuan vertikal ala mockup: urutkan menurut ly, paksa jarak
  // vertikal antar chip berurutan (h + celah). Celah mengecil (6 → 2)
  // bila tumpukan tidak muat; bila tetap meluap ke bawah, sapuan
  // mundur dari bawah, lalu sapuan maju terakhir menegakkan TOP.
  if (items.length > 0) {
    const jumlahH = items.reduce((s, it) => s + it.h, 0);
    const celah =
      items.length > 1
        ? Math.max(
            CELAH_MIN_PX,
            Math.min(
              CELAH_MAKS_PX,
              (bawah - atas - jumlahH) / (items.length - 1),
            ),
          )
        : CELAH_MAKS_PX;
    const urut = [...items].sort((a, b) => a.ly - b.ly);
    // Maju: tiap chip tidak lebih tinggi dari pendahulunya + h + celah.
    let y = atas;
    for (const it of urut) {
      it.ly = Math.max(it.ly, y);
      y = it.ly + it.h / 2 + celah + it.h / 2;
    }
    // Mundur bila meluap ke bawah: tarik dari bawah ke atas.
    const terakhir = urut[urut.length - 1]!;
    if (terakhir.ly + terakhir.h / 2 > bawah) {
      let yBawah = bawah;
      for (let i = urut.length - 1; i >= 0; i--) {
        const it = urut[i]!;
        it.ly = Math.min(it.ly, yBawah);
        yBawah = it.ly - it.h / 2 - celah - it.h / 2;
      }
    }
    // Maju terakhir: tegakkan TOP (bila sapuan mundur mendorong
    // chip pertama di atas TOP).
    let yAtas = atas;
    for (const it of urut) {
      it.ly = Math.max(it.ly, yAtas);
      yAtas = it.ly + it.h / 2 + celah + it.h / 2;
    }
  }
  for (const it of items) {
    it.garis = Math.hypot(it.lx - it.ax, it.ly - it.ay) > JARAK_GARIS_MIN_PX;
  }
  // Kembalikan urutan masuk (urutan gambar stabil).
  const urutan = new Map(daftar.map((m, i) => [m.id, i]));
  return items.sort((a, b) => (urutan.get(a.id) ?? 0) - (urutan.get(b.id) ?? 0));
}
