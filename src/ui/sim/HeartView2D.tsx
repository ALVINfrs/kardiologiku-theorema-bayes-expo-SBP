// HeartView 2D (T-404): fallback permanen dari data yang sama dengan 3D.
// SVG (react-native-svg): proyeksi (x, −y), skala 100 (1 unit model = 100 dp
// SVG), viewBox menampung pembuluh sampai y model 1,6. Penanda impuls dari
// posisiImpuls; bilik menyala mengikuti jendela event jadwal. Kent hanya
// bila mode wpw/avrt. Tick 50 ms (reduceMotion ⇒ diam).
import { useEffect, useRef, useState } from 'react';
import { Circle, Ellipse, Line, Polyline, Svg, Text } from 'react-native-svg';
import type { BeatSchedule } from '../../sim/beatSchedule';
import {
  BAGIAN,
  FOKUS_EKTOPIK,
  JALUR,
  LOOP_AVRT,
  NODE_AV,
  NODE_SA,
  PEMBULUH,
  titikLoopFlutter,
} from '../../sim/heartGeometry';
import type { BagianJantung, Titik3 } from '../../sim/heartGeometry';
import {
  bagianAktif,
  jendelaDelta,
  jendelaEktopik,
  jendelaTerblokir,
  posisiImpuls,
  posisiWaveletAf,
} from '../../sim/konduksi';
import type { ModeSimulasi } from '../../sim/rhythms';
import { useTema } from '../useTema';
import { warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';

const SKALA = 100;
const INTERVAL_TICK_MS = 50;

function proyeksi(p: Titik3): { x: number; y: number } {
  return { x: p[0] * SKALA, y: -p[1] * SKALA };
}

function bulatkan1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function HeartView2D({
  schedule,
  getTime,
  mode,
  tampilkanLabel,
  tembusPandang,
  bagianDipilih,
}: {
  schedule: BeatSchedule;
  getTime: () => number;
  mode: ModeSimulasi;
  tampilkanLabel: boolean;
  tembusPandang: boolean;
  onFpsRendah?: () => void; // diterima demi API HeartViewProps; 2D tak pernah memicunya
  /** T-411: id bagian terpilih — bilik terpilih berbingkai emas. */
  bagianDipilih?: string | null;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();

  const getTimeRef = useRef(getTime);
  useEffect(() => {
    getTimeRef.current = getTime;
  });
  const [, setDetik] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setDetik(getTimeRef.current()), INTERVAL_TICK_MS);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const tMs = getTime() * 1000;
  const aktif = bagianAktif(schedule, tMs);
  const impuls = posisiImpuls(schedule, tMs);
  const tampilKent = mode === 'wpw' || mode === 'avrt';
  // Visual mode khusus (T-407): render ulang tiap tick 50 ms, jadi
  // render-kondisional pada getTime() sudah benar di sini.
  const deltaAktif = mode === 'wpw' && jendelaDelta(schedule, tMs);
  const ektopikAktif = (mode === 'pvc' || mode === 'vt') && jendelaEktopik(schedule, tMs);
  const blokAktif = mode === 'blok' && jendelaTerblokir(schedule, tMs);
  const waveletAf = mode === 'af' ? posisiWaveletAf(schedule) : [];
  const kentJalur = JALUR.find((j) => j.id === 'accessory_kent');
  const kentMasuk: Titik3 = kentJalur
    ? kentJalur.titik[kentJalur.titik.length - 1]
    : FOKUS_EKTOPIK;
  const titikFlutter: Titik3[] = [];
  for (let i = 0; i < 16; i++) titikFlutter.push(titikLoopFlutter((2 * Math.PI * i) / 16));

  const labelSa = proyeksi(NODE_SA);
  const labelAv = proyeksi(NODE_AV);
  const labelHis = proyeksi([-0.14, 0.04, 0.04]);

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="-140 -180 280 320"
      testID="jantung-2d"
      accessibilityLabel="Jantung 2D dengan jalur konduksi"
    >
      {Object.entries(PEMBULUH).map(([id, p]) => (
        <Polyline
          key={id}
          testID={`pembuluh-${id}`}
          points={p.titik
            .map((t) => {
              const q = proyeksi(t);
              return `${bulatkan1(q.x)},${bulatkan1(q.y)}`;
            })
            .join(' ')}
          stroke={
            id === 'vessel_vcs' || id === 'vessel_vci'
              ? warnaSimulasi.vesselVen
              : warnaSimulasi.vesselArt
          }
          strokeWidth={p.radius * SKALA * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
      {(Object.keys(BAGIAN) as BagianJantung[]).map((id) => {
        const b = BAGIAN[id];
        const c = proyeksi(b.posisi);
        const menyala = id.startsWith('atrium') ? aktif.atrium : aktif.ventrikel;
        return (
          <Ellipse
            key={id}
            testID={`jantung-2d-${id}`}
            cx={bulatkan1(c.x)}
            cy={bulatkan1(c.y)}
            rx={b.skala[0] * SKALA}
            ry={b.skala[1] * SKALA}
            transform={`rotate(${bulatkan1((-b.rotZ * 180) / Math.PI)} ${bulatkan1(c.x)} ${bulatkan1(c.y)})`}
            fill={menyala ? warnaSimulasi.heartActive : warnaSimulasi.heartRest}
            fillOpacity={tembusPandang ? 0.5 : 0.9}
            // T-411: bilik terpilih berbingkai emas (ala label terpilih 3D).
            stroke={bagianDipilih === id ? warnaSimulasi.impulse : undefined}
            strokeWidth={bagianDipilih === id ? 3 : undefined}
          />
        );
      })}
      {JALUR.filter((j) => j.id !== 'accessory_kent' || tampilKent).map((j) => {
        if (j.id === 'purkinje_r' || j.id === 'purkinje_l') {
          const akar = proyeksi(j.titik[0]);
          return j.titik.slice(1).map((ujung, i) => {
            const q = proyeksi(ujung);
            return (
              <Line
                key={`${j.id}-${i}`}
                testID={`jalur-${j.id}`}
                x1={bulatkan1(akar.x)}
                y1={bulatkan1(akar.y)}
                x2={bulatkan1(q.x)}
                y2={bulatkan1(q.y)}
                stroke={warna.conductionIdle}
                strokeWidth={j.radius * SKALA * 2}
                strokeLinecap="round"
              />
            );
          });
        }
        return (
          <Polyline
            key={j.id}
            testID={`jalur-${j.id}`}
            points={j.titik
              .map((t) => {
                const q = proyeksi(t);
                return `${bulatkan1(q.x)},${bulatkan1(q.y)}`;
              })
              .join(' ')}
            stroke={
              j.id === 'accessory_kent' ? warnaSimulasi.accessory : warna.conductionIdle
            }
            strokeWidth={j.radius * SKALA * 2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );
      })}
      <Circle
        testID="node-sa"
        cx={bulatkan1(labelSa.x)}
        cy={bulatkan1(labelSa.y)}
        r={7}
        fill={warnaSimulasi.nodeGlow}
      />
      <Circle
        testID="node-av"
        cx={bulatkan1(labelAv.x)}
        cy={bulatkan1(labelAv.y)}
        r={7}
        fill={warnaSimulasi.nodeGlow}
      />
      {impuls && (
        <Circle
          testID="impuls-2d"
          cx={bulatkan1(impuls.x * SKALA)}
          cy={bulatkan1(-impuls.y * SKALA)}
          r={5}
          fill={warnaSimulasi.impulse}
        />
      )}
      {/* Visual mode khusus (T-407, §12.5). */}
      {mode === 'avrt' && (
        <Polyline
          testID="loop-avrt"
          points={LOOP_AVRT.map((t) => {
            const q = proyeksi(t);
            return `${bulatkan1(q.x)},${bulatkan1(q.y)}`;
          }).join(' ')}
          stroke={warna.conductionIdle}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {mode === 'flutter' && (
        <Polyline
          testID="loop-flutter"
          points={titikFlutter
            .map((t) => {
              const q = proyeksi(t);
              return `${bulatkan1(q.x)},${bulatkan1(q.y)}`;
            })
            .join(' ')}
          stroke={warna.conductionIdle}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {waveletAf.map((p, i) => {
        const q = proyeksi(p);
        return (
          <Circle
            key={`wavelet-${i}`}
            testID="fib-wavelet"
            cx={bulatkan1(q.x)}
            cy={bulatkan1(q.y)}
            r={4}
            fill={warnaSimulasi.impulse}
          />
        );
      })}
      {deltaAktif && (
        <Circle
          testID="ventricle_l-delta"
          cx={bulatkan1(proyeksi(kentMasuk).x)}
          cy={bulatkan1(proyeksi(kentMasuk).y)}
          r={9}
          fill={warnaSimulasi.accessory}
        />
      )}
      {ektopikAktif && (
        <Circle
          testID="fokus-ektopik"
          cx={bulatkan1(proyeksi(FOKUS_EKTOPIK).x)}
          cy={bulatkan1(proyeksi(FOKUS_EKTOPIK).y)}
          r={7}
          fill={warnaSimulasi.ectopic}
        />
      )}
      {blokAktif && (
        <Circle
          testID="impuls-terblokir"
          cx={bulatkan1(labelAv.x)}
          cy={bulatkan1(labelAv.y)}
          r={6}
          fill={warna.trace}
        />
      )}
      {tampilkanLabel && (
        <>
          <Text
            testID="label-sa"
            x={bulatkan1(labelSa.x + 10)}
            y={bulatkan1(labelSa.y - 6)}
            fontSize={12}
            fill={warna.ink}
          >
            SA
          </Text>
          <Text
            testID="label-av"
            x={bulatkan1(labelAv.x + 10)}
            y={bulatkan1(labelAv.y + 4)}
            fontSize={12}
            fill={warna.ink}
          >
            AV
          </Text>
          <Text
            testID="label-his"
            x={bulatkan1(labelHis.x + 8)}
            y={bulatkan1(labelHis.y - 8)}
            fontSize={12}
            fill={warna.ink}
          >
            His
          </Text>
        </>
      )}
    </Svg>
  );
}
