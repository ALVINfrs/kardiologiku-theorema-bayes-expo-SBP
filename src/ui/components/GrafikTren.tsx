// Tren riwayat (T-304, PRD §11.6): posterior top-1 dari waktu ke waktu +
// hitungan per hipotesis + ringkasan teks untuk pembaca layar.
// Grafik digambar tangan dengan react-native-svg (Svg + Polyline + titik),
// TANPA library chart baru. Sumbu-x = waktu (dibuat_pada), sumbu-y =
// posterior top-1 (0–1). Data kosong ⇒ state kosong, bukan crash.
// Label sumbu-y (100%/0%) tidak digambar terpisah — nilai pastinya ada di
// ringkasan teks dan di baris riwayat di bawah grafik.
import { Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import type { RiwayatTersimpan } from '../../data/repositories/riwayat';
import { KB } from '../../knowledge/seed';
import { formatTanggal } from '../../lib/format';
import { TREN_HITUNGAN, TREN_JUDUL, TREN_KOSONG } from '../../content/strings';
import { Card } from './Card';
import { SectionTitle } from './SectionTitle';
import { useTema } from '../useTema';

const LEBAR = 320;
const TINGGI = 160;
const PAD_X = 16;
const PAD_Y = 16;

interface Hitungan {
  id: string;
  nama: string;
  jumlah: number;
}

function namaHipotesis(id: string): string {
  return KB.hipotesis.find((h) => h.id === id)?.nama ?? id;
}

export function GrafikTren({ baris }: { baris: RiwayatTersimpan[] }) {
  const warna = useTema();

  if (baris.length === 0) {
    return (
      <Card>
        <SectionTitle judul={TREN_JUDUL} />
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {TREN_KOSONG}
        </Text>
      </Card>
    );
  }

  const urut = [...baris].sort(
    (a, b) => new Date(a.dibuatPada).getTime() - new Date(b.dibuatPada).getTime(),
  );
  const waktu = urut.map((b) => new Date(b.dibuatPada).getTime());
  const tMin = Math.min(...waktu);
  const tMaks = Math.max(...waktu);

  const titik = urut.map((b) => {
    const x =
      tMaks === tMin
        ? LEBAR / 2
        : PAD_X + ((new Date(b.dibuatPada).getTime() - tMin) / (tMaks - tMin)) * (LEBAR - 2 * PAD_X);
    const p = Math.min(1, Math.max(0, b.topPosterior));
    const y = TINGGI - PAD_Y - p * (TINGGI - 2 * PAD_Y);
    return { x, y, id: b.id };
  });

  const peta = new Map<string, number>();
  for (const b of urut) peta.set(b.topHipotesisId, (peta.get(b.topHipotesisId) ?? 0) + 1);
  const hitungan: Hitungan[] = [...peta.entries()]
    .map(([id, jumlah]) => ({
      id,
      nama: namaHipotesis(id),
      jumlah,
      urutanKb: KB.hipotesis.findIndex((h) => h.id === id),
    }))
    .sort((a, b) => b.jumlah - a.jumlah || a.urutanKb - b.urutanKb)
    .map(({ id, nama, jumlah }) => ({ id, nama, jumlah }));

  const ringkasan =
    `${urut.length} deteksi. ` +
    hitungan
      .map((h) => TREN_HITUNGAN.replace('{nama}', h.nama).replace('{n}', String(h.jumlah)))
      .join('. ') +
    '.';

  const tanggalPertama = formatTanggal(new Date(urut[0].dibuatPada));
  const tanggalTerakhir = formatTanggal(new Date(urut[urut.length - 1].dibuatPada));

  return (
    <Card>
      <SectionTitle judul={TREN_JUDUL} />
      <Svg width="100%" height={TINGGI} viewBox={`0 0 ${LEBAR} ${TINGGI}`}>
        <Polyline
          testID="tren-garis"
          points={titik.map((t) => `${t.x},${t.y}`).join(' ')}
          fill="none"
          stroke={warna.trace}
          strokeWidth={2}
        />
        {titik.map((t) => (
          <Circle key={t.id} cx={t.x} cy={t.y} r={4} fill={warna.trace} />
        ))}
      </Svg>
      <View className="mt-1 flex-row justify-between">
        <Text className="font-sans text-[12px] leading-[16px] text-ink-muted">
          {tanggalPertama}
        </Text>
        {urut.length > 1 ? (
          <Text className="font-sans text-[12px] leading-[16px] text-ink-muted">
            {tanggalTerakhir}
          </Text>
        ) : null}
      </View>
      <View className="mt-3 gap-1">
        {hitungan.map((h) => (
          <Text key={h.id} className="font-sans text-[14px] leading-[20px] text-ink">
            {TREN_HITUNGAN.replace('{nama}', h.nama).replace('{n}', String(h.jumlah))}
          </Text>
        ))}
      </View>
      <Text
        className="mt-3 font-sans text-[13px] leading-[18px] text-ink-muted"
        accessibilityRole="text"
        accessibilityLabel={ringkasan}
      >
        {ringkasan}
      </Text>
    </Card>
  );
}
