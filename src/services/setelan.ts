// T-111: persistensi setelan app di expo-secure-store (PRD §10.4).
// B22: modul dimuat malas — bila ExpoSecureStore hilang di Expo Go HP,
// baca ⇒ default, tulis ⇒ no-op, bukan crash. Dites di Jest, bukan
// Vitest (lihat src/ui/__tests__/SetelanService.test.ts).
import { muatModul } from '../lib/modulNative';

type SecureStoreModul = typeof import('expo-secure-store');

async function muatSS(): Promise<SecureStoreModul | null> {
  return muatModul('expo-secure-store', () => import('expo-secure-store'));
}

export interface SetelanApp {
  tema: 'sistem' | 'terang' | 'gelap';
  haptic: boolean;
  reduceMotion: 'sistem' | 'penuh' | 'kurangi';
  onboardingSelesai: boolean;
  /** T-408: tampilkan simulasi jantung 3D (false = paksa 2D). */
  simulasi_3d: boolean;
}

export const SETELAN_DEFAULT: SetelanApp = {
  tema: 'sistem',
  haptic: true,
  reduceMotion: 'sistem',
  onboardingSelesai: false,
  simulasi_3d: true,
};

const KUNCI: Record<keyof SetelanApp, string> = {
  tema: 'tema',
  haptic: 'haptic',
  reduceMotion: 'reduce_motion',
  onboardingSelesai: 'onboarding_selesai',
  simulasi_3d: 'simulasi_3d',
};

export async function bacaSetelan(): Promise<SetelanApp> {
  const ss = await muatSS();
  if (!ss) return SETELAN_DEFAULT;
  const [tema, haptic, reduceMotion, onboardingSelesai, simulasi3d] =
    await Promise.all([
      ss.getItemAsync(KUNCI.tema),
      ss.getItemAsync(KUNCI.haptic),
      ss.getItemAsync(KUNCI.reduceMotion),
      ss.getItemAsync(KUNCI.onboardingSelesai),
      ss.getItemAsync(KUNCI.simulasi_3d),
    ]);
  return {
    tema: tema === 'terang' || tema === 'gelap' ? tema : 'sistem',
    haptic: haptic === null ? true : haptic === '1',
    reduceMotion:
      reduceMotion === 'penuh' || reduceMotion === 'kurangi'
        ? reduceMotion
        : 'sistem',
    onboardingSelesai: onboardingSelesai === '1',
    simulasi_3d: simulasi3d === null ? true : simulasi3d === '1',
  };
}

/** Menulis hanya kunci yang ada di patch; boolean disimpan sebagai '1'/'0'. */
export async function simpanSetelan(patch: Partial<SetelanApp>): Promise<void> {
  const ss = await muatSS();
  if (!ss) return;
  if (patch.tema !== undefined) {
    await ss.setItemAsync(KUNCI.tema, patch.tema);
  }
  if (patch.haptic !== undefined) {
    await ss.setItemAsync(KUNCI.haptic, patch.haptic ? '1' : '0');
  }
  if (patch.reduceMotion !== undefined) {
    await ss.setItemAsync(KUNCI.reduceMotion, patch.reduceMotion);
  }
  if (patch.onboardingSelesai !== undefined) {
    await ss.setItemAsync(
      KUNCI.onboardingSelesai,
      patch.onboardingSelesai ? '1' : '0',
    );
  }
  if (patch.simulasi_3d !== undefined) {
    await ss.setItemAsync(
      KUNCI.simulasi_3d,
      patch.simulasi_3d ? '1' : '0',
    );
  }
}
