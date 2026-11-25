// T-111: persistensi setelan app di expo-secure-store (PRD §10.4).
// Modul ini meng-import expo-secure-store (native) — dites di Jest,
// bukan Vitest (lihat src/ui/__tests__/SetelanService.test.ts).
import * as SecureStore from 'expo-secure-store';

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
  const [tema, haptic, reduceMotion, onboardingSelesai, simulasi3d] =
    await Promise.all([
      SecureStore.getItemAsync(KUNCI.tema),
      SecureStore.getItemAsync(KUNCI.haptic),
      SecureStore.getItemAsync(KUNCI.reduceMotion),
      SecureStore.getItemAsync(KUNCI.onboardingSelesai),
      SecureStore.getItemAsync(KUNCI.simulasi_3d),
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
  if (patch.tema !== undefined) {
    await SecureStore.setItemAsync(KUNCI.tema, patch.tema);
  }
  if (patch.haptic !== undefined) {
    await SecureStore.setItemAsync(KUNCI.haptic, patch.haptic ? '1' : '0');
  }
  if (patch.reduceMotion !== undefined) {
    await SecureStore.setItemAsync(KUNCI.reduceMotion, patch.reduceMotion);
  }
  if (patch.onboardingSelesai !== undefined) {
    await SecureStore.setItemAsync(
      KUNCI.onboardingSelesai,
      patch.onboardingSelesai ? '1' : '0',
    );
  }
  if (patch.simulasi_3d !== undefined) {
    await SecureStore.setItemAsync(
      KUNCI.simulasi_3d,
      patch.simulasi_3d ? '1' : '0',
    );
  }
}
