// Layar Daftar (T-203, DESIGN §18.2): nama + email + sandi + konfirmasi,
// meter kekuatan, jejak yang bereaksi seperti di Masuk. Sukses ⇒
// auto-login (service sudah menulis sesi) ⇒ /(tabs).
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
import { buatAuthService, skemaDaftar } from '../../services/auth';
import {
  AUTH_DAFTAR_EMAIL,
  AUTH_DAFTAR_JUDUL,
  AUTH_DAFTAR_KONFIRMASI,
  AUTH_DAFTAR_NAMA,
  AUTH_DAFTAR_SANDI,
  AUTH_DAFTAR_SUDAH_PUNYA,
  AUTH_DAFTAR_TOMBOL,
  AUTH_EMAIL_TIDAK_VALID,
  AUTH_KONFIRMASI_BEDA,
  AUTH_NAMA_KOSONG,
  AUTH_SANDI_PENDEK,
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
import { RUANG_TAB_BAWAH } from '../theme';

type Galat = {
  nama?: string;
  email?: string;
  sandi?: string;
  konfirmasi?: string;
  umum?: string;
};

export function Daftar() {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [galat, setGalat] = useState<Galat>({});
  const [memuat, setMemuat] = useState(false);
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

  const alirPelan = () => {
    setDurasiJejak(1500);
    setUlangiJejak((u) => u + 1);
  };

  const denyut = () => {
    setDurasiJejak(undefined);
    setUlangiJejak((u) => u + 1);
  };

  const tandaiGalat = async () => {
    setJejakDatar(true);
    if (!reduceMotion) {
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error,
      ).catch(() => undefined);
    }
    timerDatar.current = setTimeout(() => setJejakDatar(false), 300);
  };

  const daftar = async () => {
    const galatBaru: Galat = {};
    try {
      skemaDaftar.parse({ nama, email, sandi });
    } catch (e) {
      if (e instanceof z.ZodError) {
        for (const masalah of e.issues) {
          if (masalah.path[0] === 'nama') galatBaru.nama = AUTH_NAMA_KOSONG;
          if (masalah.path[0] === 'email') galatBaru.email = AUTH_EMAIL_TIDAK_VALID;
          if (masalah.path[0] === 'sandi') galatBaru.sandi = AUTH_SANDI_PENDEK;
        }
      }
    }
    if (sandi !== konfirmasi) galatBaru.konfirmasi = AUTH_KONFIRMASI_BEDA;
    setGalat(galatBaru);
    if (Object.keys(galatBaru).length > 0) {
      await tandaiGalat();
      return;
    }
    denyut();
    const mulai = mulaiKetuk();
    setMemuat(true);
    catatKetuk('daftar', mulai);
    try {
      const auth = await buatAuthService();
      // B20: daftar dibatasi BATAS_AUTH_MS — lihat Login (PBKDF2).
      await denganBatasWaktu(
        auth.daftar(nama.trim(), email.trim(), sandi),
        BATAS_AUTH_MS,
      );
      router.replace('/(tabs)');
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      setGalat({
        umum: pesan === GALAT_BATAS_WAKTU ? AUTH_TERLALU_LAMA : pesan,
      });
      setMemuat(false);
      await tandaiGalat();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-paper"
    >
      <LatarKertas />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: RUANG_TAB_BAWAH }}
        className="px-6 pt-16"
      >
        <Stagger>
          <View className="items-center">
            <LogoHero tinggi={120} />
            <TraceDraw mode={jejakDatar ? 'datar' : 'normal'} ulangi={ulangiJejak} durasiMs={durasiJejak} />
            <Text className="mt-4 text-center font-display text-[28px] leading-[34px] text-ink">
              {AUTH_DAFTAR_JUDUL}
            </Text>
          </View>

          <View className="mt-6 items-center">
            <BarisChipAuth />
          </View>

          <View className="mt-8 gap-5 rounded-card border border-line bg-surface p-5">
          <FieldTeks
            label={AUTH_DAFTAR_NAMA}
            value={nama}
            onChangeText={setNama}
            galat={galat.nama}
            accessibilityLabel="daftar-nama"
            onFocus={alirPelan}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <FieldTeks
            label={AUTH_DAFTAR_EMAIL}
            value={email}
            onChangeText={setEmail}
            galat={galat.email}
            accessibilityLabel="daftar-email"
            onFocus={alirPelan}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
          />
          <FieldSandi
            label={AUTH_DAFTAR_SANDI}
            value={sandi}
            onChangeText={setSandi}
            galat={galat.sandi}
            accessibilityLabel="daftar-sandi"
            onFocus={alirPelan}
            returnKeyType="next"
          />
          <FieldSandi
            label={AUTH_DAFTAR_KONFIRMASI}
            value={konfirmasi}
            onChangeText={setKonfirmasi}
            galat={galat.konfirmasi}
            accessibilityLabel="daftar-konfirmasi"
            onFocus={alirPelan}
            returnKeyType="done"
            tampilkanMeter={false}
          />

          {galat.umum ? (
            <Text className="font-sans text-[13px] text-danger">{galat.umum}</Text>
          ) : null}

          <Button label={AUTH_DAFTAR_TOMBOL} onPress={daftar} loading={memuat} />

          <Pressable
            onPress={() => router.push('/(auth)/login')}
            className="min-h-[48px] items-center justify-center"
          >
            <Text className="font-sans text-[15px] text-trace">{AUTH_DAFTAR_SUDAH_PUNYA}</Text>
          </Pressable>
        </View>
        </Stagger>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
