// Gerbang awal (T-111/T-201, PRD §7.1): users kosong ⇒ Setup Admin;
// selain itu sesi aktif ⇒ tab utama; tanpa sesi ⇒ onboarding (belum
// selesai) atau login (sudah selesai). Urutan ini WAJIB — Setup Admin
// tidak bisa dilewati selama belum ada pengguna.
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { buatAuthService } from '../src/services/auth';
import { bacaSetelan } from '../src/services/setelan';

type Tujuan =
  | '/(setup)/setup-admin'
  | '/(tabs)'
  | '/(auth)/login'
  | '/(onboarding)';

export default function Gerbang() {
  const [tujuan, setTujuan] = useState<Tujuan | null>(null);

  useEffect(() => {
    let terpasang = true;
    (async () => {
      const auth = await buatAuthService();
      let t: Tujuan;
      if ((await auth.hitungPengguna()) === 0) {
        t = '/(setup)/setup-admin';
      } else if (await auth.sesiAktif()) {
        t = '/(tabs)';
      } else {
        const s = await bacaSetelan();
        t = s.onboardingSelesai ? '/(auth)/login' : '/(onboarding)';
      }
      if (terpasang) setTujuan(t);
    })();
    return () => {
      terpasang = false;
    };
  }, []);

  if (tujuan === null) {
    return null;
  }
  return <Redirect href={tujuan} />;
}
