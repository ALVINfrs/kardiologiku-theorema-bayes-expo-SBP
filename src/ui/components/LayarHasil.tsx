// T-109: layar Hasil — hero top-1, top 3 / semua 12, banner red flag,
// banner data estimasi, disclaimer, tombol aksi + dialog peringatan darurat.
// T-205: prop hasilAwal (detail riwayat — tampilkan hasil tersimpan tanpa
// hitung ulang dan tanpa simpan lagi) + simpan otomatis sekali bila login
// + catatan tamu.
// T-513: kartu "Pelajari lebih lanjut" (rekomendasi belajar §11.10).
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BANNER_DATA_ESTIMASI,
  BANNER_DATA_ESTIMASI_JUDUL,
  DIALOG_MENGERTI,
  DIALOG_TUTUP,
  DISCLAIMER_SHORT,
  EMERGENCY_BUTTON,
  HASIL_BAGAIMANA_KALAU,
  HASIL_EKSPOR_PDF,
  HASIL_ILUSTRASI_POLA,
  HASIL_KENAPA,
  HASIL_LIHAT_SEDIKIT,
  HASIL_LIHAT_SEMUA_12,
  HASIL_SIMULASI,
  HASIL_ULANGI,
  LABEL_HASIL_UTAMA,
  PDF_GAGAL,
  RIWAYAT_TAMU,
  SARAN_JUDUL,
  SARAN_KENAPA_LABEL,
  SARAN_TELEPON,
} from '../../content/strings';
import type { RedFlag } from '../../engine/types';
import { saranUntuk } from '../../engine/saran';
import { KB } from '../../knowledge/seed';
import { formatPersen } from '../../lib/format';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import { can } from '../../lib/rbac';
import * as layananEkspor from '../../services/export';
import * as layananRiwayat from '../../services/riwayat';
import type { HasilDeteksi } from '../../services/deteksi';
import { bukaDarurat } from '../../lib/tautan';
import { polaIrama } from '../../sim/polaStrip';
import { useDeteksi } from '../../store/deteksi';
import { useSesi } from '../../store/sesi';
import { Banner, type VarianBanner } from './Banner';
import { Button } from './Button';
import { Card } from './Card';
import { Dialog } from './Dialog';
import { ProbBar } from './ProbBar';
import { SeverityBadge } from './SeverityBadge';
import { StripEkgAnimasi } from './StripEkgAnimasi';
import { StripEkgMini } from './StripEkgMini';
import { Toast } from './Toast';
import { KartuRekomendasi } from '../belajar/KartuRekomendasi';
import { RUANG_TAB_BAWAH } from '../theme';

const VARIAN_FLAG: Record<RedFlag['tingkat'], VarianBanner> = {
  darurat: 'danger',
  segera: 'warning',
  waspada: 'warning',
};

export function LayarHasil({ hasilAwal }: { hasilAwal?: HasilDeteksi }) {
  const { bukti, hasil, mode, reset } = useDeteksi();
  const pengguna = useSesi((s) => s.pengguna);
  const peran = pengguna?.role ?? 'tamu';
  const { push, replace } = useRouter();
  const [tampilkanSemua, setTampilkanSemua] = useState(false);
  const [dialogTutup, setDialogTutup] = useState(false);
  // Detail riwayat (hasilAwal) tidak memakai bukti store — jangan alihkan.
  const kosong = !hasilAwal && Object.keys(bukti).length === 0;

  useEffect(() => {
    if (kosong) {
      replace('/(tabs)/deteksi');
    }
  }, [kosong, replace]);

  // Simpan otomatis SEKALI bila login (T-205); tamu = tidak disimpan
  // (service juga no-op bila tamu — pertahanan ganda); detail tidak simpan.
  const sudahSimpan = useRef(false);
  useEffect(() => {
    if (hasilAwal || sudahSimpan.current) return;
    sudahSimpan.current = true;
    if (pengguna) {
      void layananRiwayat.simpanRiwayatJikaLogin(hasil, bukti, mode);
    }
  }, [hasilAwal, hasil, bukti, mode, pengguna]);

  const hasilTampil = hasilAwal ?? hasil;
  const daftar = hasilTampil.hasil.daftar;
  const teratas = daftar[0];
  const hip = KB.hipotesis.find((h) => h.id === teratas.id);
  const flagDarurat = hasilTampil.flags.find((f) => f.tingkat === 'darurat');
  const barisTampil = tampilkanSemua ? daftar : daftar.slice(0, 3);
  // Baris irama yang dibuka (T-310): top-1 terbuka default; ketuk baris lain
  // menutup yang lama dan membuka yang baru (satu terbuka dalam satu waktu).
  const [iramaTerbuka, setIramaTerbuka] = useState<string | null>(teratas.id);
  // Saran tindakan (T-307): deterministik dari hasil tampil — berlaku juga
  // untuk detail riwayat; tamu tetap melihatnya (bukan data tersimpan).
  const saran = saranUntuk(KB, hasilTampil);
  // Ekspor PDF (T-305 follow-up, DEC-57/DEC-58): galat ditangkap dan
  // ditampilkan sebagai Toast — jangan biarkan janji ditolak tanpa
  // tangkapan (redbox). Pesan galat asli juga dicatat ke console (log
  // perangkat sampai ke Metro) agar langkah yang gagal ketahuan.
  const [pesanEkspor, setPesanEkspor] = useState('');
  const [mengekspor, setMengekspor] = useState(false);
  // B20: tombol Ekspor memberi umpan balik seketika (spinner) — ekspor PDF
  // native bisa makan waktu; tanpa loading, ketuk terasa mati. Tanpa batas
  // waktu: membatalkan print di tengah jalan lebih buruk daripada spinner
  // lama; pengguna bisa meninggalkan layar (komponen dilepas).
  const ekspor = async () => {
    const mulai = mulaiKetuk();
    setMengekspor(true);
    catatKetuk('ekspor-pdf', mulai);
    try {
      await layananEkspor.eksporPdf({
        hasil: hasilTampil,
        bukti,
        mode,
        namaPengguna: pengguna?.nama,
      });
    } catch (e) {
      console.log('[ekspor-pdf] galat:', e instanceof Error ? e.message : String(e));
      setPesanEkspor(PDF_GAGAL);
    } finally {
      setMengekspor(false);
    }
  };

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <View className="gap-4 pb-4">
          {hasilTampil.flags.map((flag) => (
            <Banner
              key={flag.judul}
              varian={VARIAN_FLAG[flag.tingkat]}
              judul={flag.judul}
              isi={flag.pesan}
            />
          ))}

          <Card>
            <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
              {LABEL_HASIL_UTAMA}
            </Text>
            <Text className="mt-1 font-sans-bold text-[24px] leading-[30px] text-ink">
              {teratas.nama.toUpperCase()}
            </Text>
            <Text className="mt-1 font-mono-bold text-[20px] leading-[26px] text-ink">
              {formatPersen(teratas.posterior * 100)}
            </Text>
            <View className="mt-3">
              <SeverityBadge keparahan={hip?.keparahan ?? 'rendah'} />
            </View>
            <Text className="mt-3 font-sans text-[15px] leading-[22px] text-ink-muted">
              {hip?.saran ?? ''}
            </Text>
            <View className="mt-3">
              <StripEkgAnimasi pola={polaIrama(teratas.id)} />
              <Text className="mt-1 font-sans text-[12px] leading-[16px] text-ink-muted">
                {HASIL_ILUSTRASI_POLA}
              </Text>
            </View>
          </Card>

          <View className="gap-3">
            {barisTampil.map((baris) => {
              const keparahan =
                KB.hipotesis.find((h) => h.id === baris.id)?.keparahan ?? 'rendah';
              const hipBaris = KB.hipotesis.find((h) => h.id === baris.id);
              const terbuka = iramaTerbuka === baris.id;
              return (
                <Pressable
                  key={baris.id}
                  accessibilityLabel={`hasil-irama:${baris.id}`}
                  accessibilityRole="button"
                  onPress={() => setIramaTerbuka(terbuka ? null : baris.id)}
                >
                  <ProbBar
                    nama={baris.nama}
                    persen={baris.posterior * 100}
                    keparahan={keparahan}
                  />
                  {terbuka ? (
                    <View className="mt-2 gap-2">
                      <StripEkgMini pola={polaIrama(baris.id)} />
                      <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
                        {hipBaris?.saran ?? ''}
                      </Text>
                      <Button
                        label={HASIL_KENAPA}
                        varian="ghost"
                        accessibilityLabel={`hasil-kenapa:${baris.id}`}
                        onPress={() => push('/kenapa')}
                      />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            <Button
              label={tampilkanSemua ? HASIL_LIHAT_SEDIKIT : HASIL_LIHAT_SEMUA_12}
              varian="ghost"
              onPress={() => setTampilkanSemua((s) => !s)}
            />
          </View>

          {KB.status === 'estimasi' ? (
            <Banner
              varian="dataEstimasi"
              judul={BANNER_DATA_ESTIMASI_JUDUL}
              isi={BANNER_DATA_ESTIMASI}
            />
          ) : null}

          <Card>
            <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
              {SARAN_JUDUL}
            </Text>
            <Text className="mt-3 font-sans-medium text-[15px] leading-[22px] text-ink">
              {SARAN_KENAPA_LABEL}
            </Text>
            {saran.kenapa.map((k) => (
              <Text
                key={k.variabelId}
                testID={`saran-kenapa-${k.variabelId}`}
                className="mt-1 font-sans text-[14px] leading-[20px] text-ink-muted"
              >
                {k.pertanyaan}: {k.nilaiLabel}
              </Text>
            ))}
            <Text className="mt-3 font-sans-bold text-[15px] leading-[22px] text-ink">
              {saran.judul}
            </Text>
            <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
              {saran.isi}
            </Text>
            <Text className="mt-2 font-sans text-[14px] leading-[20px] text-ink-muted">
              {saran.pengingatObat}
            </Text>
            <View className="mt-3 rounded-card border-[1.5px] border-warn bg-warn-bg p-3">
              <Text className="font-sans-medium text-[14px] leading-[20px] text-ink">
                {DISCLAIMER_SHORT}
              </Text>
            </View>
            {saran.teleponDarurat ? (
              <View className="mt-3">
                <Button
                  label={SARAN_TELEPON}
                  varian="danger"
                  accessibilityLabel="saran-telepon-darurat"
                  onPress={() => {
                    void bukaDarurat();
                  }}
                />
              </View>
            ) : null}
          </Card>

          <KartuRekomendasi daftar={daftar} />

          {!pengguna && !hasilAwal ? (
            <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
              {RIWAYAT_TAMU}
            </Text>
          ) : null}

          <View className="gap-3">
            <Button label={HASIL_KENAPA} onPress={() => push('/kenapa')} />
            <Button
              label={HASIL_BAGAIMANA_KALAU}
              varian="secondary"
              onPress={() => push('/whatif')}
            />
            {!hasilAwal && can(peran, 'eksporPdf') ? (
              <Button
                label={HASIL_EKSPOR_PDF}
                varian="secondary"
                loading={mengekspor}
                onPress={() => {
                  void ekspor();
                }}
              />
            ) : null}
            <Button
              label={HASIL_SIMULASI}
              varian="secondary"
              onPress={() => push(`/simulasi/${teratas.id}`)}
            />
            <Button
              label={EMERGENCY_BUTTON}
              varian="danger"
              onPress={() => {
                void bukaDarurat();
              }}
            />
            <Button
              label={HASIL_ULANGI}
              varian="ghost"
              onPress={() => {
                reset();
                replace('/(tabs)/deteksi');
              }}
            />
          </View>
        </View>
      </ScrollView>

      <Toast pesan={pesanEkspor} terlihat={pesanEkspor !== ''} />

      <Dialog
        terlihat={!!flagDarurat && !dialogTutup}
        judul={flagDarurat?.judul ?? ''}
        isi={flagDarurat?.pesan ?? ''}
        labelBatal={DIALOG_TUTUP}
        onBatal={() => setDialogTutup(true)}
        labelKonfirmasi={DIALOG_MENGERTI}
        onKonfirmasi={() => setDialogTutup(true)}
      />
    </View>
  );
}
