// Artikel seed (T-511): ≥ 16 artikel (§14.2: 12 aritmia + 4 umum).
import type { ArtikelSeed } from '../artikelSchema';
import { ARTIKEL_SINUS_NORMAL } from './sinusNormal';
import { ARTIKEL_SINUS_TAKIKARDIA } from './sinusTakikardia';
import { ARTIKEL_SINUS_BRADIKARDIA } from './sinusBradikardia';
import { ARTIKEL_FIBRILASI_ATRIUM } from './fibrilasiAtrium';
import { ARTIKEL_ATRIAL_FLUTTER } from './atrialFlutter';
import { ARTIKEL_SVT } from './svt';
import { ARTIKEL_PVC } from './pvc';
import { ARTIKEL_VT } from './vt';
import { ARTIKEL_WPW } from './wpw';
import { ARTIKEL_LONG_QT } from './longQt';
import { ARTIKEL_BRUGADA } from './brugada';
import { ARTIKEL_BLOK_AV } from './blokAv';
import { ARTIKEL_KONDUKSI_EKG } from './konduksiEkg';
import { ARTIKEL_BAYES } from './bayes';
import { ARTIKEL_GAYA_HIDUP } from './gayaHidup';
import { ARTIKEL_TANDA_BAHAYA } from './tandaBahaya';

export const ARTIKEL: ArtikelSeed[] = [
  ARTIKEL_SINUS_NORMAL,
  ARTIKEL_SINUS_TAKIKARDIA,
  ARTIKEL_SINUS_BRADIKARDIA,
  ARTIKEL_FIBRILASI_ATRIUM,
  ARTIKEL_ATRIAL_FLUTTER,
  ARTIKEL_SVT,
  ARTIKEL_PVC,
  ARTIKEL_VT,
  ARTIKEL_WPW,
  ARTIKEL_LONG_QT,
  ARTIKEL_BRUGADA,
  ARTIKEL_BLOK_AV,
  ARTIKEL_KONDUKSI_EKG,
  ARTIKEL_BAYES,
  ARTIKEL_GAYA_HIDUP,
  ARTIKEL_TANDA_BAHAYA,
];
