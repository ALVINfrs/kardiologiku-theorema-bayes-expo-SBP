// T-412: tab Simulasi = panggung 3D-first ala mockup (bukan daftar kartu).
// Buka tab langsung menampilkan jantung 3D + strip EKG + kontrol; irama
// dipilih lewat dropdown di panggung (ala `rhythmSelect` mockup).
// Daftar 12 irama tetap ada di tab Edukasi.
import { useState } from 'react';
import { PemutarSimulasi } from '../../src/ui/sim/PemutarSimulasi';

export default function Layar() {
  const [iramaId, setIramaId] = useState('normal');
  return <PemutarSimulasi iramaId={iramaId} onPilihIrama={setIramaId} />;
}
