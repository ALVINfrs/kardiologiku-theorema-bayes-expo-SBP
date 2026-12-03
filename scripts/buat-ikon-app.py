#!/usr/bin/env python3
"""Buat ikon aplikasi Kardiologiku (T-604, perintah Alvin 3 Des 22:02 WIB).

Desain: jantung SOLID merah (#B3122F) + garis EKG PUTIH di depannya —
minimalis, elegan, modern, vektor buatan sendiri (bukan hasil generate AI).
Menggantikan tanda outline lama (jantung garis + EKG navy).

Satu sumber geometri di file ini -> menulis 5 SVG sumber
(docs/assets/logo/) + 3 PNG 1024x1024 (assets/). PNG digambar dengan
Pillow pada 4x supersampling lalu diturunkan ke 1024 (LANCZOS) supaya
tepinya halus. Butuh: python3 + Pillow.

Jalankan dari root repo:  python3 scripts/buat-ikon-app.py
"""
from __future__ import annotations

import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SS = 4  # supersampling
UKURAN = 1024

# --- Warna (token DESIGN) ---
ROSE = (251, 241, 238)      # #FBF1EE kertas EKG
MERAH = (179, 18, 47)       # #B3122F jejak merah
PUTIH = (255, 255, 255)
MERAH_TERANG = (255, 107, 129)  # #FF6B81 (varian gelap)
GARIS_TERANG = (232, 237, 244)  # #E8EDF4 (varian gelap)
HITAM = (0, 0, 0)

# --- Geometri (ruang mark 80x72, sama seperti tanda lama) ---
# Jantung: bentuk lama yang sudah terbukti (outline) — kini diisi solid.
JANTUNG_D = "M40 62C14 44 10 24 24 16C32 12 38 17 40 23C42 17 48 12 56 16C70 24 66 44 40 62Z"
JANTUNG_KUBIK = [
    ((40, 62), (14, 44), (10, 24), (24, 16)),
    ((24, 16), (32, 12), (38, 17), (40, 23)),
    ((40, 23), (42, 17), (48, 12), (56, 16)),
    ((56, 16), (70, 24), (66, 44), (40, 62)),
]
# EKG putih di depan jantung (di dalam lebar jantung pada y=38).
# Datar - puncak kecil - lonjakan R - turun - datar. Lebar garis 3.
EKG_D = "M16 38H30L33 38L36 28L41 50L45 36H64"
EKG_TITIK = [(16, 38), (30, 38), (33, 38), (36, 28), (41, 50), (45, 36), (64, 38)]
EKG_LEBAR = 3.0

# Transformasi per varian (sama seperti tanda lama).
TR_BASE = (172, 202, 8.5)       # ikon penuh, latar rose
TR_FOREGROUND = (262, 292, 6.0)  # adaptive foreground (zona aman 66%)
TR_MONO = (262, 292, 6.0)        # monochrome, skala sama


def kubik(p0, p1, p2, p3, langkah=64):
    """Ratakan kurva Bezier kubik jadi titik-titik."""
    titik = []
    for i in range(langkah + 1):
        t = i / langkah
        u = 1 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        titik.append((x, y))
    return titik


def terapkan(titik, tr):
    tx, ty, s = tr
    return [(tx + x * s, ty + y * s) for x, y in titik]


def skala(titik, k):
    return [(x * k, y * k) for x, y in titik]


def gambar_garis_ekg(draw, titik, lebar, warna):
    """Polyline EKG dengan ujung bulat (lingkaran di kedua ujung)."""
    draw.line(titik, fill=warna, width=int(round(lebar)), joint="curve")
    r = lebar / 2
    for x, y in (titik[0], titik[-1]):
        draw.ellipse([x - r, y - r, x + r, y + r], fill=warna)


def buat_svg(latar=None, warna_jantung="#B3122F", warna_ekg="#FFFFFF",
             tr=(172, 202, 8.5)):
    tx, ty, s = tr
    isi = ""
    if latar is not None:
        isi += f'  <rect width="1024" height="1024" fill="{latar}"/>\n'
    isi += (
        f'  <g transform="translate({tx} {ty}) scale({s})">\n'
        f'    <path d="{JANTUNG_D}" fill="{warna_jantung}"/>\n'
        f'    <path d="{EKG_D}" fill="none" stroke="{warna_ekg}" stroke-width="{EKG_LEBAR}" stroke-linecap="round" stroke-linejoin="round"/>\n'
        '  </g>\n'
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">\n'
        + isi
        + '</svg>\n'
    )


def buat_svg_mark(warna_jantung, warna_ekg, mask=False):
    isi = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 72" width="80" height="72" role="img" aria-label="Kardiologiku">\n'
        '  <title>Kardiologiku</title>\n'
    )
    if mask:
        isi += (
            '  <defs>\n'
            '    <mask id="irama">\n'
            '      <rect width="80" height="72" fill="white"/>\n'
            f'      <path d="{EKG_D}" fill="none" stroke="black" stroke-width="{EKG_LEBAR}" stroke-linecap="round" stroke-linejoin="round"/>\n'
            '    </mask>\n'
            '  </defs>\n'
            f'  <path d="{JANTUNG_D}" fill="{warna_jantung}" mask="url(#irama)"/>\n'
        )
    else:
        isi += (
            f'  <path d="{JANTUNG_D}" fill="{warna_jantung}"/>\n'
            f'  <path d="{EKG_D}" fill="none" stroke="{warna_ekg}" stroke-width="{EKG_LEBAR}" stroke-linecap="round" stroke-linejoin="round"/>\n'
        )
    return isi + '</svg>\n'


def tulis(relatif, teks):
    jalan = os.path.join(ROOT, relatif)
    with open(jalan, "w", encoding="utf-8") as f:
        f.write(teks)
    print("tulis", relatif)


def render_png(relatif, mode, latar, warna_jantung, tr, mask=False,
               warna_ekg=PUTIH):
    """Gambar PNG 1024. mode 'RGB' (full-bleed) atau 'RGBA' (transparan)."""
    besar = UKURAN * SS
    if mode == "RGB":
        img = Image.new("RGB", (besar, besar), latar)
    else:
        img = Image.new("RGBA", (besar, besar), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    jantung = []
    for seg in JANTUNG_KUBIK:
        jantung += kubik(*seg)
    jantung = skala(terapkan(jantung, tr), SS)
    if mask:
        # Mask: jantung putih, garis EKG hitam (lubang).
        m = Image.new("L", (besar, besar), 0)
        dm = ImageDraw.Draw(m)
        dm.polygon(jantung, fill=255)
        garis = skala(terapkan(EKG_TITIK, tr), SS)
        lebar = EKG_LEBAR * tr[2] * SS
        dm.line(garis, fill=0, width=int(round(lebar)), joint="curve")
        r = lebar / 2
        for x, y in (garis[0], garis[-1]):
            dm.ellipse([x - r, y - r, x + r, y + r], fill=0)
        hitam = Image.new("RGBA", (besar, besar), (*HITAM, 255))
        img.paste(hitam, (0, 0), m)
    else:
        draw.polygon(jantung, fill=warna_jantung)
        garis = skala(terapkan(EKG_TITIK, tr), SS)
        gambar_garis_ekg(draw, garis, EKG_LEBAR * tr[2] * SS, warna_ekg)
    img = img.resize((UKURAN, UKURAN), Image.LANCZOS)
    jalan = os.path.join(ROOT, relatif)
    img.save(jalan, "PNG")
    print("tulis", relatif, img.mode, img.size)


def main():
    # --- SVG sumber (docs/assets/logo/) ---
    tulis("docs/assets/logo/icon-1024.svg",
          buat_svg(latar="#FBF1EE", tr=TR_BASE))
    tulis("docs/assets/logo/icon-foreground-1024.svg",
          buat_svg(latar=None, tr=TR_FOREGROUND))
    tulis("docs/assets/logo/kardiologiku-mark.svg",
          buat_svg_mark("#B3122F", "#FFFFFF"))
    tulis("docs/assets/logo/kardiologiku-mark-dark.svg",
          buat_svg_mark("#FF6B81", "#E8EDF4"))
    tulis("docs/assets/logo/kardiologiku-mark-mono.svg",
          buat_svg_mark("currentColor", "#FFFFFF", mask=True))
    # --- PNG 1024 (assets/) ---
    render_png("assets/icon-1024.png", "RGB", ROSE, MERAH, TR_BASE)
    render_png("assets/icon-foreground-1024.png", "RGBA", None,
               (*MERAH, 255), TR_FOREGROUND)
    render_png("assets/icon-monochrome-1024.png", "RGBA", None,
               (*HITAM, 255), TR_MONO, mask=True)


if __name__ == "__main__":
    main()
