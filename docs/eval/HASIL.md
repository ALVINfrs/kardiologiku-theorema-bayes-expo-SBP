# Hasil evaluasi T-601

Tanggal: 3 Desember 2026

Metode: engine `infer()` (Teorema Bayes, `src/engine/bayes.ts`) dijalankan pada 30 kasus rujukan (`docs/eval/kasus-rujukan.csv`): 12 kasus emas PRD Lampiran B + 18 kasus literatur bersumber (guideline ESC/AHA + buku teks Hampton dan Marriott). Label tiap kasus adalah diagnosis dari sumbernya; engine tidak melihat label saat inferensi. Hasil dilaporkan apa adanya.

## Ringkasan

- top-1: 29/30 (96,7%)
- top-3: 30/30 (100,0%)

## Per kasus

| id | label | prediksi top-1 | top-3 | benar |
| --- | --- | --- | --- | --- |
| G01 | fibrilasi_atrium | fibrilasi_atrium | fibrilasi_atrium, atrial_flutter, svt | top-1 |
| G02 | svt | svt | svt, sinus_takikardia, vt | top-1 |
| G03 | pvc | pvc | pvc, normal, fibrilasi_atrium | top-1 |
| G04 | sinus_takikardia | sinus_takikardia | sinus_takikardia, svt, normal | top-1 |
| G05 | sinus_bradikardia | sinus_bradikardia | sinus_bradikardia, blok_av, normal | top-1 |
| G06 | atrial_flutter | atrial_flutter | atrial_flutter, sinus_takikardia, svt | top-1 |
| G07 | vt | vt | vt, svt, fibrilasi_atrium | top-1 |
| G08 | wpw | wpw | wpw, svt, fibrilasi_atrium | top-1 |
| G09 | long_qt | long_qt | long_qt, vt, blok_av | top-1 |
| G10 | brugada | brugada | brugada, vt, long_qt | top-1 |
| G11 | blok_av | blok_av | blok_av, sinus_bradikardia, atrial_flutter | top-1 |
| G12 | normal | normal | normal, sinus_takikardia, pvc | top-1 |
| L13 | sinus_takikardia | sinus_takikardia | sinus_takikardia, svt, normal | top-1 |
| L14 | sinus_bradikardia | sinus_bradikardia | sinus_bradikardia, blok_av, normal | top-1 |
| L15 | fibrilasi_atrium | fibrilasi_atrium | fibrilasi_atrium, atrial_flutter, vt | top-1 |
| L16 | atrial_flutter | atrial_flutter | atrial_flutter, normal, pvc | top-1 |
| L17 | svt | svt | svt, sinus_takikardia, vt | top-1 |
| L18 | pvc | pvc | pvc, fibrilasi_atrium, normal | top-1 |
| L19 | vt | vt | vt, fibrilasi_atrium, svt | top-1 |
| L20 | wpw | wpw | wpw, svt, fibrilasi_atrium | top-1 |
| L21 | long_qt | long_qt | long_qt, vt, fibrilasi_atrium | top-1 |
| L22 | brugada | brugada | brugada, vt, sinus_takikardia | top-1 |
| L23 | blok_av | blok_av | blok_av, sinus_bradikardia, fibrilasi_atrium | top-1 |
| L24 | normal | normal | normal, pvc, wpw | top-1 |
| L25 | fibrilasi_atrium | fibrilasi_atrium | fibrilasi_atrium, blok_av, sinus_bradikardia | top-1 |
| L26 | sinus_takikardia | svt | svt, sinus_takikardia, vt | top-3 |
| L27 | svt | svt | svt, vt, sinus_takikardia | top-1 |
| L28 | pvc | pvc | pvc, fibrilasi_atrium, normal | top-1 |
| L29 | vt | vt | vt, fibrilasi_atrium, svt | top-1 |
| L30 | atrial_flutter | atrial_flutter | atrial_flutter, fibrilasi_atrium, pvc | top-1 |

## Matriks kebingungan (baris = label sebenarnya, kolom = prediksi top-1)

| label \ prediksi | atrial_flutter | blok_av | brugada | fibrilasi_atrium | long_qt | normal | pvc | sinus_bradikardia | sinus_takikardia | svt | vt | wpw |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| atrial_flutter | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| blok_av | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| brugada | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fibrilasi_atrium | 0 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| long_qt | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| normal | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| pvc | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| sinus_bradikardia | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 |
| sinus_takikardia | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | 0 |
| svt | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 |
| vt | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 |
| wpw | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |

## Kasus meleset (top-1)

- L26: label sinus_takikardia, prediksi svt (top-3: svt, sinus_takikardia, vt)

## Kasus meleset (di luar top-3)

Tidak ada — semua kasus masuk top-3.

## Catatan

Basis pengetahuan berstatus `estimasi` (belum tervalidasi pakar) — angka di atas mengukur engine terhadap kasus rujukan literatur, bukan akurasi diagnosis klinis. Kasus rujukan memakai bukti yang tersedia di 24 variabel KB; gambaran klinis lengkap (mis. gambaran EKG penuh, hasil lab) tidak tercakup, jadi meleset pada kasus ambigu adalah temuan evaluasi, bukan cacat yang harus ditutup-tutupi.
