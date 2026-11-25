// T-406 (pemutar) + T-412: wrapper tipis — param route → PemutarSimulasi.
// Badan pemutar tinggal di src/ui/sim/PemutarSimulasi.tsx (dipakai juga
// tab Simulasi); wrapper ini hanya memvalidasi id + mengganti route saat
// irama dipilih lewat dropdown.
import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KB } from '../../src/knowledge/seed';
import { PemutarSimulasi } from '../../src/ui/sim/PemutarSimulasi';

export default function Layar() {
  const { irama } = useLocalSearchParams<{ irama: string }>();
  const { replace } = useRouter();
  const id = typeof irama === 'string' ? irama : 'normal';
  const hipotesis = KB.hipotesis.find((h) => h.id === id);

  // Id tidak dikenal → kembali ke tab Simulasi.
  useEffect(() => {
    if (!hipotesis) replace('/(tabs)/simulasi');
  }, [hipotesis, replace]);

  if (!hipotesis) return null;

  return <PemutarSimulasi iramaId={id} onPilihIrama={(baru) => replace(`/simulasi/${baru}`)} />;
}
