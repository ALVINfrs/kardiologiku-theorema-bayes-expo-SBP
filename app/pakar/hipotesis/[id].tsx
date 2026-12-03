// Editor hipotesis Mode Pakar (T-506): prior/nama/ringkas/deskripsi/
// saran/keparahan/status/acuan + alasan wajib. Hanya pakar/admin.
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { RequireRole } from '../../../src/ui/components/RequireRole';
import { SectionTitle } from '../../../src/ui/components/SectionTitle';
import { Button } from '../../../src/ui/components/Button';
import { Chip } from '../../../src/ui/components/Chip';
import { Muatan } from '../../../src/ui/components/Muatan';
import { useSesi } from '../../../src/store/sesi';
import { BATAS_MUAT_KB_MS, denganBatasWaktu } from '../../../src/lib/batasWaktu';
import {
  detailHipotesis,
  muatKb,
  ubahHipotesis,
  type PatchHipotesis,
} from '../../../src/services/kb';
import type { BasisPengetahuan, Keparahan, StatusData } from '../../../src/engine/types';
import type { DetailHipotesis } from '../../../src/data/repositories/kb';
import {
  PAKAR_ACUAN_LABEL,
  PAKAR_ALASAN_LABEL,
  PAKAR_BERHASIL,
  PAKAR_DESKRIPSI_LABEL,
  PAKAR_GAGAL_MUAT,
  PAKAR_KEPARAHAN_LABEL,
  PAKAR_NAMA_LABEL,
  PAKAR_PRIOR_LABEL,
  PAKAR_RINGKAS_LABEL,
  PAKAR_SARAN_LABEL,
  PAKAR_SIMPAN,
  PAKAR_STATUS_LABEL,
  PAKAR_TIDAK_DITEMUKAN,
  GERBANG_COBA_LAGI,
  MUAT_PAKAR,
} from '../../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../../src/ui/theme';

const KEPARAHAN: Keparahan[] = ['rendah', 'sedang', 'tinggi', 'darurat'];
const STATUS: StatusData[] = ['estimasi', 'literatur', 'tervalidasi'];

const KE_INPUT =
  'h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink';
const KE_INPUT_BESAR =
  'rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink';

function keTeks(p: number): string {
  return String(p).replace('.', ',');
}

function dariTeks(teks: string): number {
  return Number(teks.replace(',', '.'));
}

export default function Layar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarDalam />
    </RequireRole>
  );
}

function LayarDalam() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pengguna = useSesi((s) => s.pengguna);
  const [detail, setDetail] = useState<DetailHipotesis | null>(null);
  const [kb, setKb] = useState<BasisPengetahuan | null>(null);
  const [prior, setPrior] = useState('');
  const [nama, setNama] = useState('');
  const [ringkas, setRingkas] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [saran, setSaran] = useState('');
  const [keparahan, setKeparahan] = useState<Keparahan>('rendah');
  const [status, setStatus] = useState<StatusData>('estimasi');
  const [acuan, setAcuan] = useState<string[]>([]);
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState(false);
  // B25: muat gagal/timeout atau detail tidak ada ⇒ galat + coba lagi
  // (dulu Promise.all tanpa try/catch/timeout + `if (!d) return` ⇒
  // Muatan selamanya).
  const [gagalMuat, setGagalMuat] = useState(false);
  const [pesanGalatMuat, setPesanGalatMuat] = useState('');
  const [muatUlang, setMuatUlang] = useState(0);

  useEffect(() => {
    if (!id) return;
    let terpasang = true;
    void (async () => {
      const mulai = Date.now();
      setGagalMuat(false);
      try {
        const [d, k] = await denganBatasWaktu(
          Promise.all([detailHipotesis(id), muatKb()]),
          BATAS_MUAT_KB_MS,
        );
        if (!terpasang) return;
        if (!d) {
          setPesanGalatMuat(PAKAR_TIDAK_DITEMUKAN);
          setGagalMuat(true);
          return;
        }
        setDetail(d);
        setKb(k);
        setPrior(keTeks(d.prior));
        setNama(d.nama);
        setRingkas(d.ringkas);
        setDeskripsi(d.deskripsi);
        setSaran(d.saran);
        setKeparahan(d.keparahan);
        setStatus(d.status);
        setAcuan(d.acuan);
        console.log('[pakar] muat hipotesis', `${Date.now() - mulai}ms`);
      } catch (e) {
        console.warn(
          '[pakar] muat hipotesis gagal',
          e instanceof Error ? e.message : String(e),
        );
        if (terpasang) {
          setPesanGalatMuat(PAKAR_GAGAL_MUAT);
          setGagalMuat(true);
        }
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [id, muatUlang]);

  if (!detail || !kb) {
    if (gagalMuat) {
      return (
        <View className="flex-1 items-center justify-center gap-3 bg-paper px-6">
          <Text
            testID="pakar-galat-muat"
            className="text-center font-sans text-[15px] leading-[22px] text-ink"
          >
            {pesanGalatMuat}
          </Text>
          <Button label={GERBANG_COBA_LAGI} onPress={() => setMuatUlang((n) => n + 1)} />
        </View>
      );
    }
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Muatan label={MUAT_PAKAR} />
      </View>
    );
  }

  const simpan = async () => {
    if (!pengguna) return;
    setGalat('');
    setBerhasil(false);
    const patch: PatchHipotesis = {
      prior: dariTeks(prior),
      nama: nama.trim(),
      ringkas: ringkas.trim(),
      deskripsi: deskripsi.trim(),
      saran: saran.trim(),
      keparahan,
      status,
      acuan,
    };
    try {
      await ubahHipotesis(pengguna.role, id ?? '', patch, alasan, pengguna.id);
      setBerhasil(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  const toggleAcuan = (sumberId: string) => {
    setAcuan((sebelum) =>
      sebelum.includes(sumberId)
        ? sebelum.filter((s) => s !== sumberId)
        : [...sebelum, sumberId],
    );
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] text-ink">{detail.nama}</Text>

      <View className="mt-6 gap-4">
        <View>
          <SectionTitle judul={PAKAR_PRIOR_LABEL} />
          <TextInput
            testID="pakar-prior"
            value={prior}
            onChangeText={setPrior}
            keyboardType="decimal-pad"
            className={KE_INPUT}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_NAMA_LABEL} />
          <TextInput
            testID="pakar-nama"
            value={nama}
            onChangeText={setNama}
            className={KE_INPUT}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_RINGKAS_LABEL} />
          <TextInput
            testID="pakar-ringkas"
            value={ringkas}
            onChangeText={setRingkas}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_DESKRIPSI_LABEL} />
          <TextInput
            testID="pakar-deskripsi"
            value={deskripsi}
            onChangeText={setDeskripsi}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_SARAN_LABEL} />
          <TextInput
            testID="pakar-saran"
            value={saran}
            onChangeText={setSaran}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_KEPARAHAN_LABEL} />
          <View className="flex-row flex-wrap gap-2">
            {KEPARAHAN.map((k) => (
              <Chip
                key={k}
                label={k}
                aktif={keparahan === k}
                onPress={() => setKeparahan(k)}
              />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul={PAKAR_STATUS_LABEL} />
          <View className="flex-row flex-wrap gap-2">
            {STATUS.map((s) => (
              <Chip key={s} label={s} aktif={status === s} onPress={() => setStatus(s)} />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul={PAKAR_ACUAN_LABEL} />
          <View className="flex-row flex-wrap gap-2">
            {Object.entries(kb.acuan).map(([sumberId, judul]) => (
              <Chip
                key={sumberId}
                label={judul}
                aktif={acuan.includes(sumberId)}
                onPress={() => toggleAcuan(sumberId)}
              />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul={PAKAR_ALASAN_LABEL} />
          <TextInput
            testID="pakar-alasan"
            value={alasan}
            onChangeText={setAlasan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        {galat !== '' && (
          <Text testID="pakar-galat" className="font-sans text-[15px] text-warn">
            {galat}
          </Text>
        )}
        {berhasil && (
          <Text testID="pakar-berhasil" className="font-sans text-[15px] text-ink">
            {PAKAR_BERHASIL}
          </Text>
        )}
        <Button label={PAKAR_SIMPAN} onPress={() => void simpan()} />
      </View>
    </ScrollView>
  );
}
