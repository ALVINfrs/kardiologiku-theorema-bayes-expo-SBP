// Layar Masuk (T-203, DESIGN §18.2): judul, jejak yang bereaksi (fokus ⇒
// alir pelan; input valid ⇒ satu denyut; galat ⇒ mendatar 300 ms + haptic
// galat ringan + pesan inline), validasi inline, tampil/sembunyi sandi,
// meter kekuatan, keyboard-avoiding, tombol Tamu ghost, tautan Daftar.
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { z } from 'zod';
import { buatAuthService, skemaMasuk } from '../../services/auth';
import {
  AUTH_EMAIL_TIDAK_VALID,
  AUTH_GAGAL,
  AUTH_MASUK_BELUM_PUNYA,
  AUTH_MASUK_EMAIL,
  AUTH_MASUK_JUDUL,
  AUTH_MASUK_SANDI,
  AUTH_MASUK_TAMU,
  AUTH_MASUK_TOMBOL,
  AUTH_MEMPROSES_HASH,
  AUTH_MEMPROSES_HASH_PERSEN,
  AUTH_SANDI_PENDEK,
  AUTH_TERKUNCI,
  AUTH_TERLALU_LAMA,
} from '../../content/strings';
import {
  BATAS_AUTH_MS,
  GALAT_BATAS_WAKTU,
  denganBatasWaktu,
} from '../../lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import { useReduceMotion } from '../useReduceMotion';
import { Button } from './Button';
import { BarisChipAuth } from './BarisChipAuth';
import { FieldSandi, FieldTeks } from './FieldAuth';
import { LatarKertas } from './LatarKertas';
import { LogoHero } from './Logo';
import { Stagger, TraceDraw } from './motion';

type Galat = { email?: string; sandi?: string; umum?: string };

export function Login() {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [galat, setGalat] = useState<Galat>({});
  const [memuat, setMemuat] = useState(false);
  // B14: progres derivasi PBKDF2 (0..1) — layar menampilkan persen jujur
  // selama hash dihitung, bukan teks statis.
  const [kemajuanHash, setKemajuanHash] = useState<number | undefined>(undefined);
  const [jejakDatar, setJejakDatar] = useState(false);
  const [ulangiJejak, setUlangiJejak] = useState(0);
  const [durasiJejak, setDurasiJejak] = useState<number | undefined>(undefined);
  const timerDatar = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerDatar.current) clearTimeout(timerDatar.current);
    },
    [],
  );

  /** Fokus input ⇒ jejak mengalir pelan (DESIGN §18.2). */
  const alirPelan = () => {
    setDurasiJejak(1500);
    setUlangiJejak((u) => u + 1);
  };

  /** Input valid ⇒ satu denyut. */
  const denyut = () => {
    setDurasiJejak(undefined);
    setUlangiJejak((u) => u + 1);
  };

  /** Galat ⇒ jejak mendatar 300 ms + haptic galat (tanpa haptic bila reduceMotion). */
  const tandaiGalat = async () => {
    setJejakDatar(true);
    if (!reduceMotion) {
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error,
      ).catch(() => undefined);
    }
    timerDatar.current = setTimeout(() => setJejakDatar(false), 300);
  };

  const masuk = async () => {
    const galatBaru: Galat = {};
    try {
      skemaMasuk.parse({ email, sandi });
    } catch (e) {
      if (e instanceof z.ZodError) {
        for (const masalah of e.issues) {
          if (masalah.path[0] === 'email') galatBaru.email = AUTH_EMAIL_TIDAK_VALID;
          if (masalah.path[0] === 'sandi') galatBaru.sandi = AUTH_SANDI_PENDEK;
        }
      }
    }
    // DESIGN §18.2: sandi ≥ 8 divalidasi inline di layar Masuk.
    if (sandi.length > 0 && sandi.length < 8) galatBaru.sandi = AUTH_SANDI_PENDEK;
    setGalat(galatBaru);
    if (Object.keys(galatBaru).length > 0) {
      await tandaiGalat();
      return;
    }
    denyut();
    const mulai = mulaiKetuk();
    setMemuat(true);
    catatKetuk('masuk', mulai);
    setKemajuanHash(undefined);
    try {
      const auth = await buatAuthService();
      // B20: login dibatasi BATAS_AUTH_MS (PBKDF2 ≈ 10–15 dtk di HP; 30 dtk
      // = 2× cadangan) — menggantung tidak boleh membuat tombol loading
      // selamanya; timeout ⇒ galat ramah + tombol pulih.
      await denganBatasWaktu(
        auth.login(email.trim(), sandi, (p) => setKemajuanHash(p)),
        BATAS_AUTH_MS,
      );
      router.replace('/(tabs)');
      // Sukses ⇒ layar diganti; loading tidak perlu dimatikan.
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      if (pesan === AUTH_TERKUNCI) {
        const auth = await buatAuthService();
        const detik = await auth.sisaDetikKunci(email.trim());
        setGalat({ umum: AUTH_TERKUNCI.replace('{detik}', String(detik)) });
      } else if (pesan === AUTH_GAGAL) {
        // Pesan generik — sama untuk email tak dikenal dan sandi salah.
        setGalat({ umum: AUTH_GAGAL });
      } else if (pesan === GALAT_BATAS_WAKTU) {
        setGalat({ umum: AUTH_TERLALU_LAMA });
      } else {
        setGalat({ umum: pesan });
      }
      setMemuat(false);
      setKemajuanHash(undefined);
      await tandaiGalat();
    }
  };

  const masukTamu = async () => {
    const auth = await buatAuthService();
    auth.masukTamu();
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-paper"
    >
      <LatarKertas />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
        className="px-6 pb-8 pt-16"
      >
        <Stagger>
          <View className="items-center">
            <LogoHero tinggi={120} />
            <TraceDraw mode={jejakDatar ? 'datar' : 'normal'} ulangi={ulangiJejak} durasiMs={durasiJejak} />
            <Text className="mt-4 text-center font-display text-[28px] leading-[34px] text-ink">
              {AUTH_MASUK_JUDUL}
            </Text>
          </View>

          <View className="mt-6 items-center">
            <BarisChipAuth />
          </View>

          <View className="mt-8 gap-5 rounded-card border border-line bg-surface p-5">
          <FieldTeks
            label={AUTH_MASUK_EMAIL}
            value={email}
            onChangeText={setEmail}
            galat={galat.email}
            accessibilityLabel="masuk-email"
            onFocus={alirPelan}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
          />
          <FieldSandi
            label={AUTH_MASUK_SANDI}
            value={sandi}
            onChangeText={setSandi}
            galat={galat.sandi}
            accessibilityLabel="masuk-sandi"
            onFocus={alirPelan}
            returnKeyType="done"
            tampilkanMeter={false}
          />

          {galat.umum ? (
            <Text className="font-sans text-[13px] text-danger">{galat.umum}</Text>
          ) : null}

          <Button label={AUTH_MASUK_TOMBOL} onPress={masuk} loading={memuat} />
          {memuat ? (
            <Text className="text-center font-sans text-[13px] text-ink-muted">
              {kemajuanHash === undefined
                ? AUTH_MEMPROSES_HASH
                : AUTH_MEMPROSES_HASH_PERSEN.replace(
                    '{persen}',
                    String(Math.round(kemajuanHash * 100)),
                  )}
            </Text>
          ) : null}
          <Button label={AUTH_MASUK_TAMU} varian="ghost" onPress={masukTamu} />

          <Pressable
            onPress={() => router.push('/(auth)/daftar')}
            className="min-h-[48px] items-center justify-center"
          >
            <Text className="font-sans text-[15px] text-trace">{AUTH_MASUK_BELUM_PUNYA}</Text>
          </Pressable>
        </View>
        </Stagger>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
