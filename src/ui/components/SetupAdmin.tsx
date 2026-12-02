// Setup Admin pertama (T-201, PRD §7.1): layar ini muncul bila tabel
// `users` masih kosong dan TIDAK BISA dilewati (tanpa tombol Lewati/Kembali).
// Visual mengikuti bahasa DESIGN §18.2 (judul, label field, fokus bercincin
// trace, pesan galat inline). Validasi memakai skemaDaftar (zod, T-202).
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { buatAuthService, skemaDaftar } from '../../services/auth';
import {
  BATAS_AUTH_MS,
  GALAT_BATAS_WAKTU,
  denganBatasWaktu,
} from '../../lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import {
  AUTH_EMAIL_TIDAK_VALID,
  AUTH_KONFIRMASI_BEDA,
  AUTH_MEMPROSES_HASH,
  AUTH_NAMA_KOSONG,
  AUTH_SANDI_PENDEK,
  AUTH_TERLALU_LAMA,
  SETUP_ADMIN_BUAT,
  SETUP_ADMIN_EMAIL,
  SETUP_ADMIN_JUDUL,
  SETUP_ADMIN_KONFIRMASI,
  SETUP_ADMIN_NAMA,
  SETUP_ADMIN_SANDI,
  SETUP_ADMIN_SUBJUDUL,
} from '../../content/strings';
import { useTema } from '../useTema';
import { Button } from './Button';
import { BarisChipAuth } from './BarisChipAuth';
import { LatarKertas } from './LatarKertas';
import { LogoHero } from './Logo';
import { Stagger, TraceDraw } from './motion';

type GalatField = {
  nama?: string;
  email?: string;
  sandi?: string;
  konfirmasi?: string;
  umum?: string;
};

export function SetupAdmin() {
  const router = useRouter();
  const warna = useTema();
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [fokus, setFokus] = useState<string | null>(null);
  const [galat, setGalat] = useState<GalatField>({});
  const [memuat, setMemuat] = useState(false);

  const garis = (field: string) => ({
    borderColor: galat[field as keyof GalatField]
      ? warna.danger
      : fokus === field
        ? warna.trace
        : warna.line,
  });

  const buat = async () => {
    const galatBaru: GalatField = {};
    try {
      skemaDaftar.parse({ nama, email, sandi });
    } catch (e) {
      if (e instanceof z.ZodError) {
        for (const masalah of e.issues) {
          const field = masalah.path[0];
          if (field === 'nama') galatBaru.nama = AUTH_NAMA_KOSONG;
          if (field === 'email') galatBaru.email = AUTH_EMAIL_TIDAK_VALID;
          if (field === 'sandi') galatBaru.sandi = AUTH_SANDI_PENDEK;
        }
      }
    }
    if (sandi !== konfirmasi) galatBaru.konfirmasi = AUTH_KONFIRMASI_BEDA;
    setGalat(galatBaru);
    if (Object.keys(galatBaru).length > 0) return;
    const mulai = mulaiKetuk();
    setMemuat(true);
    catatKetuk('setup-admin', mulai);
    // DIAGNOSTIK HP (sementara, hapus setelah verdict HP — DEC-46): jejak
    // waktu tiap tahap di log Metro, supaya ketahuan di mana tombol macet.
    console.log('[setup-admin] mulai');
    // Satu frame supaya spinner + status sempat tampil sebelum hash PBKDF2
    // (100 rb iterasi) menyita thread JS.
    await new Promise((r) => setTimeout(r, 50));
    try {
      const auth = await buatAuthService();
      console.log('[setup-admin] auth siap');
      // B20: setup dibatasi BATAS_AUTH_MS — lihat Login (PBKDF2).
      await denganBatasWaktu(
        auth.setupAdmin(nama.trim(), email.trim(), sandi),
        BATAS_AUTH_MS,
      );
      console.log('[setup-admin] admin dibuat');
      router.replace('/(onboarding)');
      // Sukses ⇒ layar diganti; tidak perlu mematikan loading (komponen
      // dilepas). setMemuat(false) hanya di jalur galat, supaya tombol
      // bisa ditekan lagi — dan supaya tidak ada setState pasca-await
      // di jalur sukses yang memicu peringatan act() di tes.
    } catch (e) {
      console.log('[setup-admin] galat', e);
      const pesan = e instanceof Error ? e.message : String(e);
      setGalat({
        umum: pesan === GALAT_BATAS_WAKTU ? AUTH_TERLALU_LAMA : pesan,
      });
      setMemuat(false);
    }
  };

  return (
    <View className="flex-1 bg-paper px-6 pb-8 pt-16">
      <LatarKertas />
      <Stagger>
        <View className="items-center">
          <LogoHero tinggi={140} />
          <TraceDraw />
          <Text className="mt-6 text-center font-display text-[28px] leading-[34px] text-ink">
            {SETUP_ADMIN_JUDUL}
          </Text>
          <Text className="mt-2 text-center font-sans text-[15px] leading-[22px] text-ink-muted">
            {SETUP_ADMIN_SUBJUDUL}
          </Text>
        </View>

        <View className="mt-6 items-center">
          <BarisChipAuth />
        </View>

        <View className="mt-8 gap-5 rounded-card border border-line bg-surface p-5">
        <View>
          <Text className="mb-2 font-sans text-[15px] text-ink">{SETUP_ADMIN_NAMA}</Text>
          <TextInput
            accessibilityLabel="setup-nama"
            value={nama}
            onChangeText={setNama}
            onFocus={() => setFokus('nama')}
            onBlur={() => setFokus(null)}
            autoCapitalize="words"
            returnKeyType="next"
            className="min-h-[48px] rounded-[8px] border-[1.5px] bg-surface px-4 font-sans text-[15px] text-ink"
            style={garis('nama')}
          />
          {galat.nama ? <Text className="mt-1 font-sans text-[13px] text-danger">{galat.nama}</Text> : null}
        </View>

        <View>
          <Text className="mb-2 font-sans text-[15px] text-ink">{SETUP_ADMIN_EMAIL}</Text>
          <TextInput
            accessibilityLabel="setup-email"
            value={email}
            onChangeText={setEmail}
            onFocus={() => setFokus('email')}
            onBlur={() => setFokus(null)}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            className="min-h-[48px] rounded-[8px] border-[1.5px] bg-surface px-4 font-sans text-[15px] text-ink"
            style={garis('email')}
          />
          {galat.email ? <Text className="mt-1 font-sans text-[13px] text-danger">{galat.email}</Text> : null}
        </View>

        <View>
          <Text className="mb-2 font-sans text-[15px] text-ink">{SETUP_ADMIN_SANDI}</Text>
          <TextInput
            accessibilityLabel="setup-sandi"
            value={sandi}
            onChangeText={setSandi}
            onFocus={() => setFokus('sandi')}
            onBlur={() => setFokus(null)}
            secureTextEntry
            returnKeyType="next"
            className="min-h-[48px] rounded-[8px] border-[1.5px] bg-surface px-4 font-sans text-[15px] text-ink"
            style={garis('sandi')}
          />
          {galat.sandi ? <Text className="mt-1 font-sans text-[13px] text-danger">{galat.sandi}</Text> : null}
        </View>

        <View>
          <Text className="mb-2 font-sans text-[15px] text-ink">{SETUP_ADMIN_KONFIRMASI}</Text>
          <TextInput
            accessibilityLabel="setup-konfirmasi"
            value={konfirmasi}
            onChangeText={setKonfirmasi}
            onFocus={() => setFokus('konfirmasi')}
            onBlur={() => setFokus(null)}
            secureTextEntry
            returnKeyType="done"
            className="min-h-[48px] rounded-[8px] border-[1.5px] bg-surface px-4 font-sans text-[15px] text-ink"
            style={garis('konfirmasi')}
          />
          {galat.konfirmasi ? (
            <Text className="mt-1 font-sans text-[13px] text-danger">{galat.konfirmasi}</Text>
          ) : null}
        </View>

        {galat.umum ? (
          <Text className="font-sans text-[13px] text-danger">{galat.umum}</Text>
        ) : null}

        <Button label={SETUP_ADMIN_BUAT} onPress={buat} loading={memuat} />
        {memuat ? (
          <Text className="text-center font-sans text-[13px] text-ink-muted">
            {AUTH_MEMPROSES_HASH}
          </Text>
        ) : null}
      </View>
      </Stagger>
    </View>
  );
}
