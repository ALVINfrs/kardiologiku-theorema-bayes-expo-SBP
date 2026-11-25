// Basis pengetahuan seed (T-101, PRD §9.4).
// Satu sumber kebenaran: docs/kb-seed.v0.1.json (jangan salin berkas).
// Divalidasi saat impor — seed rusak = throw (fail fast).
import dokumen from '../../docs/kb-seed.v0.1.json';
import { parseBasisPengetahuan } from './validate';
import type { BasisPengetahuan } from '../engine/types';

export const KB: BasisPengetahuan = parseBasisPengetahuan(dokumen);
export const VERSI_KB: string = KB.versi;
