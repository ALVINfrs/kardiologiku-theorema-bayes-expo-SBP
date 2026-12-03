// Miniatur ilustrasi (R3-12): varian thumbnail 64×64 untuk daftar artikel
// + header pembaca. Ilustrasi penuh (320×140 + label) bila dirender apa
// adanya di kotak 64×64 hanya menampilkan pojok kiri-atasnya (crop,
// bukan skala) — strip jadi satu garis tipis, label jadi huruf
// terpotong ("P", "N Cepa*", "×") seperti di screenshot Alvin 16:53.
// Miniatur menggambar ulang khusus ukuran kecil: strip = satu-dua detak
// memenuhi kotak (tanpa label); diagram = satu ikon Lucide yang
// mewakili isinya (tanpa teks sama sekali).
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  Activity,
  Gauge,
  HeartPulse,
  Route,
  Sigma,
} from 'lucide-react-native';
import { useTema } from '../../useTema';
import { StripStatis } from './StripStatis';

/** Ukuran miniatur — harus sama dengan kotak pemanggil (h-16 w-16). */
export const MINIATUR_UKURAN = 64;
/** Jendela strip mini: ~2 detak pada 75 bpm — satu-dua lonjakan QRS. */
const JENDELA_MINI_DETIK = 1.6;

const IKON_MINIATUR: Record<string, LucideIcon> = {
  il_konduksi: Route,
  il_bpm_kategori: Gauge,
  il_bayes_alur: Sigma,
  il_nadi_cara: HeartPulse,
};

/** Id strip (il_ekg_*) atau il_gelombang_pqrst ⇒ id irama stripnya. */
function iramaMini(id: string): string | null {
  if (id === 'il_gelombang_pqrst') return 'normal';
  if (id.startsWith('il_ekg_')) return id.slice('il_ekg_'.length);
  return null;
}

export function Miniatur({ id }: { id: string }) {
  const warna = useTema();
  const iramaId = iramaMini(id);
  if (iramaId) {
    return (
      <View
        testID={`ilustrasi-${id}`}
        className="h-16 w-16 items-center justify-center"
      >
        <StripStatis
          iramaId={iramaId}
          lebar={MINIATUR_UKURAN}
          tinggi={MINIATUR_UKURAN}
          jendelaDetik={JENDELA_MINI_DETIK}
        />
      </View>
    );
  }
  const Ikon = IKON_MINIATUR[id] ?? Activity;
  return (
    <View
      testID={`ilustrasi-${id}`}
      className="h-16 w-16 items-center justify-center"
    >
      <View testID={`miniatur-ikon-${id}`}>
        <Ikon size={32} color={warna.trace} />
      </View>
    </View>
  );
}
