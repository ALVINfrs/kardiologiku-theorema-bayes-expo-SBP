// Rekomendasi belajar dari hasil deteksi (T-512, PRD §11.10).
// Murni (tanpa react-native). Tanpa persentase diagnosis di kartu
// rekomendasi tanpa disclaimer — fungsi ini hanya mengembalikan
// kebutuhan + alasan; tampilan diatur di T-513.
export interface PosteriorDeteksi {
  hipotesisId: string;
  nama: string;
  posterior: number;
}

export interface Rekomendasi {
  topikId: string;
  kebutuhan: number;
  alasan: string;
}

/**
 * bobotDeteksi(topik) = Σ posterior(h) untuk h ∈ hipotesis(topik),
 * dari deteksi TERAKHIR (≤ 7 hari). Tanpa deteksi ⇒ 0.
 */
export function bobotDeteksi(
  topikId: string,
  posteriorDeteksi: PosteriorDeteksi[] | null,
  petaTopikHipotesis: Record<string, string[]>,
): number {
  if (!posteriorDeteksi) return 0;
  const hip = new Set(petaTopikHipotesis[topikId] ?? []);
  return posteriorDeteksi
    .filter((p) => hip.has(p.hipotesisId))
    .reduce((a, p) => a + p.posterior, 0);
}

/**
 * kebutuhan(topik) = bobotDeteksi·(1 − pL) + 0,15·(1 − pL).
 * Kembalikan 3 teratas, urut kebutuhan menurun (seri: urutan topik).
 * posteriorDeteksi = deteksi terakhir yang masih ≤ 7 hari, atau null.
 */
export function susun(
  posteriorDeteksi: PosteriorDeteksi[] | null,
  mastery: { topikId: string; pL: number }[],
  topikIds: string[],
  petaTopikHipotesis: Record<string, string[]>,
): Rekomendasi[] {
  // R3-21: hipotesis TERATAS deteksi (posterior terbesar) — "condong ke"
  // hanya boleh menyebut hipotesis ini. Dulu: bobot > 0 saja ⇒ posterior
  // 0,9% (PVC) pun diklaim "condong ke", padahal hasil teratasnya
  // Irama Sinus Normal 98,3% (laporan Alvin 3 Des 19:17 WIB).
  const teratas =
    posteriorDeteksi && posteriorDeteksi.length > 0
      ? [...posteriorDeteksi].sort((a, b) => b.posterior - a.posterior)[0]
      : null;
  const pLPerTopik = new Map(mastery.map((m) => [m.topikId, m.pL]));
  const hasil: Rekomendasi[] = topikIds.map((topikId) => {
    const pL = pLPerTopik.get(topikId) ?? 0.2;
    const bobot = bobotDeteksi(topikId, posteriorDeteksi, petaTopikHipotesis);
    const kebutuhan = bobot * (1 - pL) + 0.15 * (1 - pL);
    const namaTeratas =
      posteriorDeteksi
        ?.filter((p) => (petaTopikHipotesis[topikId] ?? []).includes(p.hipotesisId))
        .sort((a, b) => b.posterior - a.posterior)[0]?.nama ?? null;
    const alasan =
      teratas && namaTeratas === teratas.nama
        ? `Hasil deteksimu condong ke ${namaTeratas}, dan topik ini belum kamu kuasai.`
        : 'Topik ini belum kamu kuasai.';
    return { topikId, kebutuhan, alasan };
  });
  hasil.sort((a, b) => b.kebutuhan - a.kebutuhan);
  return hasil.slice(0, 3);
}
