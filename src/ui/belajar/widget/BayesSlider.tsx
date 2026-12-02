// Widget bayes-slider (T-509, §14.2): dua hipotesis; geser prior dan
// likelihood ⇒ bar posterior + rumus berjalan. Rumus sama dengan engine
// (Bayes dua hipotesis): P(A|E) = P(A)·P(E|A) / (P(A)·P(E|A) + P(B)·P(E|B)).
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
  EDUKASI_BAYES_PRIOR,
  EDUKASI_BAYES_POSTERIOR,
  EDUKASI_WIDGET_BAYES,
  WIDGET_TIDAK_VALID,
} from '../../../content/strings';
import { ProbBar } from '../../components/ProbBar';
import { Penggeser } from './Penggeser';

function formatDesimal(n: number): string {
  return n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

export function BayesSlider({
  hipotesisA = 'Fibrilasi atrium',
  hipotesisB = 'Atrial flutter',
  prior = 0.3,
  lhA = 0.8,
  lhB = 0.2,
}: {
  hipotesisA?: string;
  hipotesisB?: string;
  prior?: number;
  lhA?: number;
  lhB?: number;
}) {
  const [p, setP] = useState(prior);
  const [a, setA] = useState(lhA);
  const [b, setB] = useState(lhB);
  const posterior = (p * a) / (p * a + (1 - p) * b);
  // B4: input tak valid (NaN, di luar 0..1, atau penyebut 0) ⇒ fallback
  // teks, bukan 'NaN'.
  const valid =
    [p, a, b].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
    Number.isFinite(posterior);
  if (!valid) {
    return (
      <View className="gap-3">
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {EDUKASI_WIDGET_BAYES}
        </Text>
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {WIDGET_TIDAK_VALID}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_WIDGET_BAYES}
      </Text>
      <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
        {hipotesisA}
      </Text>
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {hipotesisB}
      </Text>
      <Penggeser
        label={`${EDUKASI_BAYES_PRIOR} P(A)`}
        nilai={p}
        min={0.05}
        maks={0.95}
        langkah={0.05}
        formatNilai={formatDesimal}
        onUbah={setP}
        testID="bayes-prior"
      />
      <Penggeser
        label="P(E|A)"
        nilai={a}
        min={0.05}
        maks={0.95}
        langkah={0.05}
        formatNilai={formatDesimal}
        onUbah={setA}
        testID="bayes-lh-a"
      />
      <Penggeser
        label="P(E|B)"
        nilai={b}
        min={0.05}
        maks={0.95}
        langkah={0.05}
        formatNilai={formatDesimal}
        onUbah={setB}
        testID="bayes-lh-b"
      />
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {`P(A|E) = ${formatDesimal(p)} × ${formatDesimal(a)} ÷ (${formatDesimal(p)} × ${formatDesimal(a)} + ${formatDesimal(1 - p)} × ${formatDesimal(b)}) = ${formatDesimal(posterior)}`}
      </Text>
      <ProbBar nama={EDUKASI_BAYES_POSTERIOR} persen={posterior * 100} keparahan="rendah" />
      <Text className="font-mono-bold text-[20px] leading-[26px] text-ink">
        {formatDesimal(posterior)}
      </Text>
    </View>
  );
}
