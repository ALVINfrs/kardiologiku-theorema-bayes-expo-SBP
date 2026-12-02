// Ikon Lucide per mode kuis + per lencana (B12): tiap mode/lencana
// langsung bisa dibedakan sekilas. DEC-20: Lucide, stroke 1.75.
// Glyph dipilih dari nama/arti tiap mode/lencana — kalau pemilik tidak
// suka satu ikon, ganti di peta ini (satu baris per ikon). Semua nama
// terverifikasi ada di lucide-react-native terpasang (2 Des 2026).
import type { LucideIcon } from 'lucide-react-native';
import {
  Activity,
  AudioLines,
  AudioWaveform,
  BookOpen,
  Brain,
  CalendarDays,
  Flame,
  Gauge,
  Heart,
  HeartPulse,
  Library,
  Map,
  OctagonPause,
  Percent,
  Play,
  Route,
  Ruler,
  Search,
  ShieldExclamationPoint,
  Shuffle,
  Sigma,
  Siren,
  Star,
  Stethoscope,
  Timer,
  TriangleExclamationPoint,
  Trophy,
  Zap,
} from 'lucide-react-native';

export const IKON_MODE: Record<string, LucideIcon> = {
  latihan: Brain,
  ujian: BookOpen,
  ekg: Activity,
  kasus: Stethoscope,
  harian: CalendarDays,
};

export const IKON_LENCANA_STATIS: Record<string, LucideIcon> = {
  pembaca_pertama: BookOpen,
  kutu_buku: Library,
  detak_7: Flame,
  detak_30: Trophy,
  kuis_perdana: Play,
  skor_sempurna: Star,
  ahli_ekg: Activity,
  detektif_pasien: Search,
  bayes_sejati: Sigma,
  peta_lengkap: Map,
  siaga_darurat: Siren,
};

export const IKON_TOPIK: Record<string, LucideIcon> = {
  konduksi_ekg: AudioWaveform,
  sinus: HeartPulse,
  fibrilasi_atrium: Zap,
  atrial_flutter: AudioLines,
  svt: Timer,
  pvc: Shuffle,
  vt: Gauge,
  wpw: Route,
  long_qt: Ruler,
  brugada: ShieldExclamationPoint,
  blok_av: OctagonPause,
  tanda_bahaya: TriangleExclamationPoint,
  gaya_hidup: Heart,
  bayes: Percent,
};
