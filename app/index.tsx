// Gerbang awal (T-111): arahkan ke onboarding bila belum selesai, ke tab
// bila sudah. Pemeriksaan sesi (T-201, Fase 2) ditambahkan di sini nanti.
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { bacaSetelan } from '../src/services/setelan';

export default function Gerbang() {
  const [onboardingSelesai, setOnboardingSelesai] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    let terpasang = true;
    bacaSetelan().then((s) => {
      if (terpasang) {
        setOnboardingSelesai(s.onboardingSelesai);
      }
    });
    return () => {
      terpasang = false;
    };
  }, []);

  if (onboardingSelesai === null) {
    return null;
  }
  return (
    <Redirect href={onboardingSelesai ? '/(tabs)' : '/(onboarding)'} />
  );
}
