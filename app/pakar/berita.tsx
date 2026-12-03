// Layar CRUD Berita untuk Pakar/Admin (T-504, PRD §14): tambah/ubah/
// hapus berita + atur URL feed JSON. Dijaga RequireRole; layanan
// tetap menolak peran lain (pertahanan berlapis).
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import {
  EDUKASI_BERITA_FEED_MUAT,
  EDUKASI_BERITA_HAPUS,
  EDUKASI_BERITA_HAPUS_ISI,
  EDUKASI_BERITA_HAPUS_JUDUL,
  EDUKASI_BERITA_JUDUL,
  EDUKASI_BERITA_KOSONG,
  EDUKASI_BERITA_LABEL_FEED,
  EDUKASI_BERITA_LABEL_GAMBAR,
  EDUKASI_BERITA_LABEL_JUDUL,
  EDUKASI_BERITA_LABEL_RINGKASAN,
  EDUKASI_BERITA_LABEL_SUMBER,
  EDUKASI_BERITA_LABEL_TANGGAL,
  EDUKASI_BERITA_LABEL_URL,
  EDUKASI_BERITA_SIMPAN,
  EDUKASI_BERITA_TAMBAH,
  EDUKASI_BERITA_UBAH,
} from '../../src/content/strings';
import {
  bacaFeedUrl,
  daftarBerita,
  hapusBerita,
  muatFeed,
  simpanFeedUrl,
  tambahBerita,
  ubahBerita,
  type Berita,
} from '../../src/services/berita';
import { useSesi } from '../../src/store/sesi';
import { ILUSTRASI, Ilustrasi } from '../../src/ui/belajar/ilustrasi';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { Dialog } from '../../src/ui/components/Dialog';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { RequireRole } from '../../src/ui/components/RequireRole';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';

const KELAS_INPUT =
  'h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink';

function LayarBeritaPakarDalam() {
  const pengguna = useSesi((s) => s.pengguna);
  const [daftar, setDaftar] = useState<Berita[]>([]);
  const [judul, setJudul] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [sumberNama, setSumberNama] = useState('');
  const [url, setUrl] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [ilustrasiId, setIlustrasiId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [feedUrl, setFeedUrl] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Berita | null>(null);

  const muatDaftar = async () => {
    setDaftar(await daftarBerita());
  };

  useEffect(() => {
    // Muat awal di IIFE (bukan panggil muatDaftar lokal — lint
    // set-state-in-effect menandai pemanggilan fungsi komponen yang
    // memanggil setState dari dalam effect).
    void (async () => {
      setDaftar(await daftarBerita());
      const u = await bacaFeedUrl();
      if (u) setFeedUrl(u);
    })();
  }, []);

  const bersihkanForm = () => {
    setJudul('');
    setRingkasan('');
    setSumberNama('');
    setUrl('');
    setTanggal('');
    setIlustrasiId(null);
    setEditId(null);
  };

  const simpan = async () => {
    if (!pengguna) return;
    setGalat(null);
    setInfo(null);
    try {
      const input = {
        judul,
        ringkasan: ringkasan === '' ? null : ringkasan,
        sumberNama,
        url,
        tanggal: tanggal === '' ? null : tanggal,
        ilustrasiId,
      };
      if (editId) await ubahBerita(pengguna.role, editId, input);
      else await tambahBerita(pengguna.role, input, { penggunaId: pengguna.id });
      bersihkanForm();
      await muatDaftar();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  const muatFeedSekarang = async () => {
    setGalat(null);
    setInfo(null);
    try {
      await simpanFeedUrl(feedUrl);
      const hasil = await muatFeed(feedUrl);
      setInfo(`Feed dimuat: ${hasil.ditambah} berita.`);
      await muatDaftar();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
        {EDUKASI_BERITA_JUDUL}
      </Text>

      <View className="mb-4 gap-2">
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_JUDUL}
        </Text>
        <TextInput
          testID="berita-judul"
          value={judul}
          onChangeText={setJudul}
          className={KELAS_INPUT}
        />
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_RINGKASAN}
        </Text>
        <TextInput
          testID="berita-ringkasan"
          value={ringkasan}
          onChangeText={setRingkasan}
          multiline
          maxLength={200}
          className="h-24 rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink"
        />
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {`${ringkasan.length}/200`}
        </Text>
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_SUMBER}
        </Text>
        <TextInput
          testID="berita-sumber"
          value={sumberNama}
          onChangeText={setSumberNama}
          className={KELAS_INPUT}
        />
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_URL}
        </Text>
        <TextInput
          testID="berita-url"
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          keyboardType="url"
          className={KELAS_INPUT}
        />
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_TANGGAL}
        </Text>
        <TextInput
          testID="berita-tanggal"
          value={tanggal}
          onChangeText={setTanggal}
          placeholder="2026-12-02"
          className={KELAS_INPUT}
        />
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_GAMBAR}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {Object.keys(ILUSTRASI).map((id) => (
            <Pressable
              key={id}
              testID={`berita-ilustrasi-${id}`}
              accessibilityLabel={`berita-ilustrasi-${id}`}
              onPress={() => setIlustrasiId(ilustrasiId === id ? null : id)}
              className={`h-16 w-16 overflow-hidden rounded-card border-2 ${ilustrasiId === id ? 'border-ink bg-surface' : 'border-line bg-surface'}`}
            >
              <Ilustrasi id={id} mini />
            </Pressable>
          ))}
        </View>
        {galat ? (
          <Text className="font-sans text-[15px] leading-[22px] text-warn">{galat}</Text>
        ) : null}
        {info ? (
          <Text className="font-sans text-[15px] leading-[22px] text-ok">{info}</Text>
        ) : null}
        <Button label={editId ? EDUKASI_BERITA_SIMPAN : EDUKASI_BERITA_TAMBAH} onPress={() => void simpan()} />
      </View>

      <View className="mb-4 gap-2">
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {EDUKASI_BERITA_LABEL_FEED}
        </Text>
        <TextInput
          testID="berita-feed-url"
          value={feedUrl}
          onChangeText={setFeedUrl}
          autoCapitalize="none"
          keyboardType="url"
          className={KELAS_INPUT}
        />
        <Button label={EDUKASI_BERITA_FEED_MUAT} varian="secondary" onPress={() => void muatFeedSekarang()} />
      </View>

      {daftar.length === 0 ? (
        <EmptyState judul={EDUKASI_BERITA_JUDUL} isi={EDUKASI_BERITA_KOSONG} />
      ) : (
        <View className="gap-3">
          {daftar.map((b) => (
            <Card key={b.id}>
              <Text className="mb-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                {b.judul}
              </Text>
              <Text className="mb-3 font-sans text-[14px] leading-[20px] text-ink-muted">
                {[b.sumberNama, b.tanggal].filter((x) => x !== null && x !== '').join(' · ')}
              </Text>
              <View className="flex-row gap-2">
                <Button
                  label={EDUKASI_BERITA_UBAH}
                  varian="secondary"
                  onPress={() => {
                    setEditId(b.id);
                    setJudul(b.judul);
                    setRingkasan(b.ringkasan ?? '');
                    setSumberNama(b.sumberNama);
                    setUrl(b.url);
                    setTanggal(b.tanggal ?? '');
                    setIlustrasiId(b.ilustrasiId ?? null);
                  }}
                />
                <Button
                  label={EDUKASI_BERITA_HAPUS}
                  varian="danger"
                  onPress={() => setHapusTarget(b)}
                />
              </View>
            </Card>
          ))}
        </View>
      )}

      <Dialog
        terlihat={hapusTarget !== null}
        judul={EDUKASI_BERITA_HAPUS_JUDUL}
        isi={hapusTarget ? EDUKASI_BERITA_HAPUS_ISI.replace('{judul}', hapusTarget.judul) : ''}
        onBatal={() => setHapusTarget(null)}
        onKonfirmasi={() => {
          const target = hapusTarget;
          setHapusTarget(null);
          if (target && pengguna) {
            void hapusBerita(pengguna.role, target.id).then(() => void muatDaftar());
          }
        }}
      />
    </ScrollView>
  );
}

export default function LayarBeritaPakar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarBeritaPakarDalam />
    </RequireRole>
  );
}
