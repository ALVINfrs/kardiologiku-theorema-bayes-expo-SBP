// Kelola pengguna (T-207, admin): daftar pengguna, ubah peran, toggle
// nonaktif, hapus (Dialog). Aksi pada admin terakhir dinonaktifkan di UI
// (tombol disabled + keterangan) DAN ditolak service (pertahanan ganda).
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import {
  ADMIN_AKTIFKAN,
  ADMIN_GAGAL,
  ADMIN_HAPUS,
  ADMIN_HAPUS_ISI,
  ADMIN_HAPUS_JUDUL,
  ADMIN_JUDUL,
  ADMIN_KOSONG,
  ADMIN_NONAKTIF,
  ADMIN_NONAKTIFKAN,
  ADMIN_TERAKHIR,
  PROFIL_PERAN_ADMIN,
  PROFIL_PERAN_PAKAR,
  PROFIL_PERAN_USER,
} from '../../content/strings';
import type { Pengguna, UserRepository } from '../../data/repositories/user';
import type { Role } from '../../engine/types';
import * as layananAdmin from '../../services/admin';
import { Button } from './Button';
import { Card } from './Card';
import { Dialog } from './Dialog';

const LABEL_PERAN = {
  user: PROFIL_PERAN_USER,
  pakar: PROFIL_PERAN_PAKAR,
  admin: PROFIL_PERAN_ADMIN,
} as const;

const SEMUA_PERAN: Role[] = ['user', 'pakar', 'admin'];

export function KelolaPengguna() {
  const [daftar, setDaftar] = useState<Pengguna[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Pengguna | null>(null);

  const muat = async () => {
    const repo = await layananAdmin.buatUserRepository();
    setDaftar(await layananAdmin.daftarPengguna(repo));
  };

  useEffect(() => {
    let terpasang = true;
    (async () => {
      const repo = await layananAdmin.buatUserRepository();
      const d = await layananAdmin.daftarPengguna(repo);
      if (terpasang) setDaftar(d);
    })();
    return () => {
      terpasang = false;
    };
  }, []);

  const jalankan = async (aksi: (repo: UserRepository) => Promise<void>) => {
    setGalat(null);
    try {
      const repo = await layananAdmin.buatUserRepository();
      await aksi(repo);
      await muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : ADMIN_GAGAL);
    }
  };

  const adalahTerakhir = (pengguna: Pengguna): boolean => {
    if (!daftar) return false;
    const admin = daftar.filter((p) => p.role === 'admin');
    return admin.length === 1 && admin[0].id === pengguna.id;
  };

  const renderBaris = ({ item }: { item: Pengguna }) => {
    const terakhir = adalahTerakhir(item);
    return (
      <View testID={`pengguna-${item.id}`} className="mb-3">
        <Card>
          <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
            {item.nama}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {item.email}
          </Text>
          <Text
            testID={`peran-saat-ini-${item.id}`}
            className="mt-1 font-sans-medium text-[15px] leading-[22px] text-ink"
          >
            {LABEL_PERAN[item.role]}
          </Text>
          {item.disabled ? (
            <Text className="mt-1 font-sans text-[13px] leading-[18px] text-trace">
              {ADMIN_NONAKTIF}
            </Text>
          ) : null}
          <View className="mt-2 flex-row gap-2">
            {SEMUA_PERAN.map((role) => {
              const nonaktif = terakhir && role !== 'admin';
              const aktif = item.role === role;
              return (
                <Pressable
                  key={role}
                  testID={`ubah-peran-${item.id}-${role}`}
                  accessibilityRole="button"
                  accessibilityLabel={LABEL_PERAN[role]}
                  accessibilityState={{ selected: aktif, disabled: nonaktif }}
                  disabled={nonaktif}
                  onPress={() =>
                    jalankan((repo) => layananAdmin.ubahRolePengguna(repo, item.id, role))
                  }
                  className={`h-10 items-center justify-center rounded-chip border-[1.5px] px-4 ${
                    aktif ? 'border-trace bg-trace-soft' : 'border-line bg-surface'
                  } ${nonaktif ? 'opacity-50' : ''}`}
                >
                  <Text
                    className={`font-sans-medium text-[15px] leading-[22px] ${
                      aktif ? 'text-trace' : 'text-ink'
                    }`}
                  >
                    {LABEL_PERAN[role]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {terakhir ? (
            <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
              {ADMIN_TERAKHIR}
            </Text>
          ) : null}
          <View className="mt-3 flex-row gap-2">
            <Button
              label={item.disabled ? ADMIN_AKTIFKAN : ADMIN_NONAKTIFKAN}
              varian="ghost"
              disabled={terakhir}
              onPress={() =>
                jalankan((repo) =>
                  layananAdmin.nonaktifkanPengguna(repo, item.id, !item.disabled),
                )
              }
            />
            <Button
              label={ADMIN_HAPUS}
              varian="danger"
              disabled={terakhir}
              onPress={() => setHapusTarget(item)}
            />
          </View>
        </Card>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-paper">
      {galat ? (
        <Text className="px-4 pt-4 font-sans text-[13px] leading-[18px] text-trace">
          {galat}
        </Text>
      ) : null}
      <FlatList
        data={daftar ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderBaris}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
            {ADMIN_JUDUL}
          </Text>
        }
        ListEmptyComponent={
          daftar === null ? undefined : (
            <Text className="py-8 text-center font-sans text-[15px] leading-[22px] text-ink-muted">
              {ADMIN_KOSONG}
            </Text>
          )
        }
      />
      <Dialog
        terlihat={hapusTarget !== null}
        judul={ADMIN_HAPUS_JUDUL}
        isi={
          hapusTarget ? ADMIN_HAPUS_ISI.replace('{nama}', hapusTarget.nama) : ''
        }
        onBatal={() => setHapusTarget(null)}
        onKonfirmasi={async () => {
          const target = hapusTarget;
          setHapusTarget(null);
          if (target) {
            await jalankan((repo) => layananAdmin.hapusPengguna(repo, target.id));
          }
        }}
      />
    </View>
  );
}
