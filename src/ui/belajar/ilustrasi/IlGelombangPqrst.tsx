// il_gelombang_pqrst (T-510, Lampiran F.5): satu detak normal berlabel
// P, Q, R, S, T, PR, QT. Posisi label dihitung dari event jadwal detak
// pertama (PRD §12.1): P = ATRIA_START + 40 ms (SIM-VALIDASI.md §4.3),
// QRS = VENT_START..VENT_END (R = puncak di antaranya), T = REPOL_PEAK,
// QT berakhir di VENT_START + (REPOL_PEAK − VENT_START) / 0,65.
// Satu detak direntangkan selebar ilustrasi agar label muat — skema,
// bukan skala kertas EKG (tanpa kisi).
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { buatJadwal, type BeatSchedule } from '../../../sim/beatSchedule';
import { sintesisEkg } from '../../../sim/ekgSynth';
import { iramaDariId } from '../../../sim/rhythms';
import { useTema } from '../../useTema';
import { STRIP_DP_PER_MV, buatJalurTrace } from './StripStatis';

const LEBAR = 320;
const TINGGI = 140;
const RR_MS = 800; // satu detak normal (75 bpm)
const FREKUENSI_CUPLIK_HZ = 250;

function cariEvent(schedule: BeatSchedule, kind: string): number {
  const e = schedule.events.find((x) => x.kind === kind);
  if (!e) throw new Error(`Event tidak ada: ${kind}`);
  return e.tMs;
}

function Label({
  teks,
  x,
  y,
}: {
  teks: string;
  x: number;
  y: number;
}) {
  return (
    <Text
      className="absolute font-mono-bold text-[13px] leading-[16px] text-ink"
      style={{ left: Math.max(0, Math.min(x - 8, LEBAR - 16)), top: Math.max(0, y) }}
    >
      {teks}
    </Text>
  );
}

export function IlGelombangPqrst() {
  const warna = useTema();
  const schedule = useMemo(() => buatJadwal(iramaDariId('normal'), 10000, 1), []);
  const jalur = useMemo(
    () => buatJalurTrace(schedule, 0, RR_MS / 1000, LEBAR, TINGGI),
    [schedule],
  );
  const path = useMemo(() => Skia.Path.MakeFromSVGString(jalur), [jalur]);

  const label = useMemo(() => {
    const tAtria = cariEvent(schedule, 'ATRIA_START');
    const tVent = cariEvent(schedule, 'VENT_START');
    const tVentAkhir = cariEvent(schedule, 'VENT_END');
    const tRepol = cariEvent(schedule, 'REPOL_PEAK');
    const tQtAkhir = tVent + (tRepol - tVent) / 0.65;
    const yDari = (tMs: number) => {
      const nilai = sintesisEkg(schedule, tMs);
      return Math.min(Math.max(TINGGI / 2 - nilai * STRIP_DP_PER_MV, 0), TINGGI);
    };
    const xDari = (tMs: number) => (tMs / RR_MS) * LEBAR;
    // R = puncak nilai di jendela QRS.
    let tR = tVent;
    let nilaiR = -Infinity;
    for (let t = tVent; t <= tVentAkhir; t += 1000 / FREKUENSI_CUPLIK_HZ) {
      const nilai = sintesisEkg(schedule, t);
      if (nilai > nilaiR) {
        nilaiR = nilai;
        tR = t;
      }
    }
    return {
      p: { x: xDari(tAtria + 40), y: yDari(tAtria + 40) - 24 },
      q: { x: xDari(tVent + 8), y: TINGGI / 2 + 26 },
      r: { x: xDari(tR), y: yDari(tR) - 24 },
      s: { x: xDari(tVentAkhir - 8), y: TINGGI / 2 + 26 },
      t: { x: xDari(tRepol), y: yDari(tRepol) - 24 },
      pr: { x: xDari((tAtria + tVent) / 2), y: TINGGI - 16 },
      qt: { x: xDari((tVent + tQtAkhir) / 2), y: TINGGI - 16 },
    };
  }, [schedule]);

  if (!path) return null;
  return (
    <View testID="ilustrasi-il_gelombang_pqrst" className="relative" style={{ height: TINGGI }}>
      <Canvas style={{ width: LEBAR, height: TINGGI }}>
        <Path path={path} color={warna.trace} strokeWidth={2} style="stroke" />
      </Canvas>
      <Label teks="P" x={label.p.x} y={label.p.y} />
      <Label teks="Q" x={label.q.x} y={label.q.y} />
      <Label teks="R" x={label.r.x} y={label.r.y} />
      <Label teks="S" x={label.s.x} y={label.s.y} />
      <Label teks="T" x={label.t.x} y={label.t.y} />
      <Label teks="PR" x={label.pr.x} y={label.pr.y} />
      <Label teks="QT" x={label.qt.x} y={label.qt.y} />
    </View>
  );
}
