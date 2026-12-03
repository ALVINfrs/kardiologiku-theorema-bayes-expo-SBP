// Layar Jurnal (T-503, PRD §14): daftar review PubMed per hipotesis.
// Tanpa abstrak (DEC-13). Offline ⇒ hasil cache + label "data
// tersimpan". Konten publik — tamu boleh membaca; cache perangkat
// bersama (bukan data pengguna), jadi simpan tetap jalan untuk tamu.
// R3-19: cache dulu (tampil instan, tanpa tunggu jaringan) + segarkan
// di latar; semua fase layanan berbatas + ber-log `[jurnal]`; kosong ⇒
// EmptyState + tombol Coba lagi (bukan Muatan selamanya).
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { KB } from '../../src/knowledge/seed';
import {
  bacaJurnalCache,
  cariJurnal,
  kueriHipotesis,
  type Jurnal,
} from '../../src/services/pubmed';
import {
  EDUKASI_JURNAL_BUKA,
  EDUKASI_JURNAL_JUDUL,
  EDUKASI_JURNAL_MEMUAT,
  EDUKASI_JURNAL_TERSIMPAN,
  EDUKASI_JURNAL_TIDAK_ADA,
  GERBANG_COBA_LAGI,
} from '../../src/content/strings';
import { Button } from '../../src/ui/components/Button';
import { Muatan } from '../../src/ui/components/Muatan';
import { Card } from '../../src/ui/components/Card';
import { Chip } from '../../src/ui/components/Chip';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';

export default function LayarJurnal() {
  const [hipotesisId, setHipotesisId] = useState('normal');
  const [daftar, setDaftar] = useState<Jurnal[] | null>(null);
  const [dariCache, setDariCache] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [percobaan, setPercobaan] = useState(0);
  // R3-19: cache yang mendarat SESUDAH jaringan tidak boleh menimpa
  // hasil segar (balapan dua janji di efek yang sama).
  const jaringanMendarat = useRef(false);

  const cobaLagi = () => {
    setMemuat(true);
    setPercobaan((p) => p + 1);
  };

  useEffect(() => {
    let terpasang = true;
    jaringanMendarat.current = false;
    // R3-19: cache dulu — tampil instan bila ada (data lokal, tanpa
    // tunggu jaringan 0,74 KB/s); jaringan menyusul di latar.
    // (Lint: setState muat di sini dilarang — status muat dipasang
    // di penangan ketuk chip / tombol coba lagi, bukan di efek.)
    void bacaJurnalCache(hipotesisId)
      .then((cache) => {
        if (!terpasang || jaringanMendarat.current || cache.length === 0) return;
        setDaftar(cache);
        setDariCache(true);
        setMemuat(false);
      })
      .catch(() => {
        // Tanpa cache ⇒ tetap tunggu jaringan (berbatas di layanan).
      });
    void cariJurnal(kueriHipotesis(hipotesisId), hipotesisId)
      .then((hasil) => {
        if (!terpasang) return;
        jaringanMendarat.current = true;
        setDaftar(hasil.jurnal);
        setDariCache(hasil.dariCache);
        setMemuat(false);
      })
      .catch(() => {
        // B15: galat total (termasuk jalur cache ikut gagal) ⇒ daftar
        // kosong + tombol coba lagi, bukan Muatan selamanya. Cache
        // yang sudah tampil dibiarkan.
        if (!terpasang) return;
        setDaftar((d) => d ?? []);
        setMemuat(false);
      });
    return () => {
      terpasang = false;
    };
  }, [hipotesisId, percobaan]);

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
        {EDUKASI_JURNAL_JUDUL}
      </Text>
      <View className="mb-4 flex-row flex-wrap gap-2">
        {KB.hipotesis.map((h) => (
          <Chip
            key={h.id}
            label={h.nama}
            aktif={hipotesisId === h.id}
            onPress={() => {
              setMemuat(true);
              setHipotesisId(h.id);
            }}
            accessibilityLabel={`jurnal-hipotesis-${h.id}`}
          />
        ))}
      </View>
      {dariCache ? (
        <Text
          testID="jurnal-tersimpan"
          className="mb-3 font-sans text-[14px] leading-[20px] text-ink-muted"
        >
          {EDUKASI_JURNAL_TERSIMPAN}
        </Text>
      ) : null}
      {memuat || daftar === null ? (
        <Muatan label={EDUKASI_JURNAL_MEMUAT} />
      ) : daftar.length === 0 ? (
        <EmptyState
          judul={EDUKASI_JURNAL_JUDUL}
          isi={EDUKASI_JURNAL_TIDAK_ADA}
          labelTombol={GERBANG_COBA_LAGI}
          onTombol={cobaLagi}
        />
      ) : (
        <View className="gap-3">
          {daftar.map((j) => (
            <Card key={j.pmid}>
              <Text className="mb-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                {j.judul}
              </Text>
              <Text className="mb-3 font-sans text-[14px] leading-[20px] text-ink-muted">
                {[j.penulis, j.jurnal, j.tahun].filter((x) => x !== null && x !== '').join(' · ')}
              </Text>
              <Button
                label={EDUKASI_JURNAL_BUKA}
                varian="secondary"
                onPress={() => void Linking.openURL(j.url)}
              />
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
