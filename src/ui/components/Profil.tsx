// Profil akun (T-206): info akun, ganti sandi, hapus akun (Dialog
// konfirmasi), pintasan, tombol Keluar; tamu ⇒ CTA Daftar. Tautan role
// DISEMBUNYIKAN via can() (rbac.ts) — bukan dibungkus <RequireRole>:
// RequireRole mengalihkan seluruh layar bila peran tidak cocok (T-204),
// sedangkan di sini tautan hanya tidak ditampilkan (penyembunyian menu,
// ruling pre-flight Fase 2).
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AUTH_DAFTAR_TOMBOL,
  AUTH_GAGAL,
  AUTH_KONFIRMASI_BEDA,
  AUTH_SANDI_PENDEK,
  PENGATURAN_JUDUL,
  PROFIL_GANTI_SANDI,
  PROFIL_HAPUS_AKUN,
  PROFIL_HAPUS_ISI,
  PROFIL_HAPUS_JUDUL,
  PROFIL_JUDUL,
  PROFIL_KELOLA_PENGGUNA,
  PROFIL_KELUAR,
  PROFIL_KONFIRMASI_SANDI,
  PROFIL_MODE_PAKAR,
  PROFIL_PERAN_ADMIN,
  PROFIL_PERAN_PAKAR,
  PROFIL_PERAN_USER,
  PROFIL_SANDI_BARU,
  PROFIL_SANDI_BERHASIL,
  PROFIL_SANDI_LAMA,
  PROFIL_TAMU,
  RIWAYAT_JUDUL,
  TENTANG_JUDUL,
} from '../../content/strings';
import { can } from '../../lib/rbac';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import * as auth from '../../services/auth';
import { useSesi } from '../../store/sesi';
import { Button } from './Button';
import { Card } from './Card';
import { Dialog } from './Dialog';
import { FieldSandi } from './FieldAuth';
import { RUANG_TAB_BAWAH } from '../theme';

const LABEL_PERAN = {
  user: PROFIL_PERAN_USER,
  pakar: PROFIL_PERAN_PAKAR,
  admin: PROFIL_PERAN_ADMIN,
} as const;

export function Profil() {
  const router = useRouter();
  const pengguna = useSesi((s) => s.pengguna);
  const [sandiLama, setSandiLama] = useState('');
  const [sandiBaru, setSandiBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const [mengganti, setMengganti] = useState(false);
  const [dialogHapus, setDialogHapus] = useState(false);

  if (!pengguna) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Text className="text-center font-sans text-[15px] leading-[22px] text-ink">
          {PROFIL_TAMU}
        </Text>
        <View className="mt-4 w-full">
          <Button label={AUTH_DAFTAR_TOMBOL} onPress={() => router.push('/(auth)/daftar')} />
        </View>
      </View>
    );
  }

  const peran = pengguna.role;

  const gantiSandi = async () => {
    setGalat(null);
    setSukses(false);
    if (sandiBaru.length < 8) {
      setGalat(AUTH_SANDI_PENDEK);
      return;
    }
    if (sandiBaru !== konfirmasi) {
      setGalat(AUTH_KONFIRMASI_BEDA);
      return;
    }
    // B20: ganti sandi = hash PBKDF2 10–15 dtk tanpa umpan balik apa pun —
    // tombol kini spinner seketika; finally supaya tidak nyangkut.
    const mulai = mulaiKetuk();
    setMengganti(true);
    catatKetuk('ganti-sandi', mulai);
    try {
      const layanan = await auth.buatAuthService();
      await layanan.gantiSandi(sandiLama, sandiBaru);
      setSandiLama('');
      setSandiBaru('');
      setKonfirmasi('');
      setSukses(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : AUTH_GAGAL);
    } finally {
      setMengganti(false);
    }
  };

  const hapusAkun = async () => {
    setDialogHapus(false);
    const layanan = await auth.buatAuthService();
    await layanan.hapusAkun();
    router.replace('/(auth)/login');
  };

  const keluar = async () => {
    const layanan = await auth.buatAuthService();
    await layanan.logout();
    router.replace('/(auth)/login');
  };

  const pintasan: { label: string; ke: '/riwayat' | '/pengaturan' | '/tentang' }[] = [
    { label: RIWAYAT_JUDUL, ke: '/riwayat' },
    { label: PENGATURAN_JUDUL, ke: '/pengaturan' },
    { label: TENTANG_JUDUL, ke: '/tentang' },
  ];

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
          {PROFIL_JUDUL}
        </Text>
        <Card>
          <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
            {pengguna.nama}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {pengguna.email}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {LABEL_PERAN[peran]}
          </Text>
        </Card>

        <View className="mt-4 gap-3">
          <FieldSandi
            label={PROFIL_SANDI_LAMA}
            accessibilityLabel="profil-sandi-lama"
            value={sandiLama}
            onChangeText={setSandiLama}
            tampilkanMeter={false}
          />
          <FieldSandi
            label={PROFIL_SANDI_BARU}
            accessibilityLabel="profil-sandi-baru"
            value={sandiBaru}
            onChangeText={setSandiBaru}
          />
          <FieldSandi
            label={PROFIL_KONFIRMASI_SANDI}
            accessibilityLabel="profil-sandi-konfirmasi"
            value={konfirmasi}
            onChangeText={setKonfirmasi}
            tampilkanMeter={false}
          />
          {galat ? (
            <Text className="font-sans text-[13px] leading-[18px] text-trace">{galat}</Text>
          ) : null}
          {sukses ? (
            <Text className="font-sans text-[13px] leading-[18px] text-ink">
              {PROFIL_SANDI_BERHASIL}
            </Text>
          ) : null}
          <Button label={PROFIL_GANTI_SANDI} onPress={gantiSandi} loading={mengganti} />
        </View>

        <View className="mt-4 gap-3">
          {pintasan.map((item) => (
            <Pressable
              key={item.ke}
              accessibilityRole="button"
              onPress={() => router.push(item.ke)}
            >
              <Card>
                <Text className="font-sans text-[15px] leading-[22px] text-ink">
                  {item.label}
                </Text>
              </Card>
            </Pressable>
          ))}
          {can(peran, 'lihatModePakar') ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/pakar')}>
              <Card>
                <Text className="font-sans text-[15px] leading-[22px] text-ink">
                  {PROFIL_MODE_PAKAR}
                </Text>
              </Card>
            </Pressable>
          ) : null}
          {can(peran, 'kelolaPengguna') ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/admin/pengguna')}
            >
              <Card>
                <Text className="font-sans text-[15px] leading-[22px] text-ink">
                  {PROFIL_KELOLA_PENGGUNA}
                </Text>
              </Card>
            </Pressable>
          ) : null}
        </View>

        <View className="mt-4 gap-3 pb-6">
          <Button label={PROFIL_KELUAR} varian="ghost" onPress={keluar} />
          <Button label={PROFIL_HAPUS_AKUN} varian="danger" onPress={() => setDialogHapus(true)} />
        </View>
      </ScrollView>
      <Dialog
        terlihat={dialogHapus}
        judul={PROFIL_HAPUS_JUDUL}
        isi={PROFIL_HAPUS_ISI}
        onBatal={() => setDialogHapus(false)}
        onKonfirmasi={hapusAkun}
      />
    </View>
  );
}
