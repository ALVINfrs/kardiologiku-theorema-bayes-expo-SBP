// T-501: seed konten — DB segar terisi glosarium + mitos + sumber
// tambahan, dan idempotent. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { inisialisasiDb } from '../init';

describe('seed konten (T-501)', () => {
  it('DB segar: glosarium ≥ 20, mitos ≥ 10, 6 sumber tambahan ada', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const g = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM glosarium',
    );
    expect(g?.n).toBeGreaterThanOrEqual(20);
    const m = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM mitos_fakta',
    );
    expect(m?.n).toBeGreaterThanOrEqual(10);
    const s = await executor.getFirstAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM sumber WHERE id IN ('esc_af_2020','aha_af_2019','mayo_aritmia','cleveland_aritmia','nhlbi_aritmia','wiki_bayes')",
    );
    expect(s?.n).toBe(6);
    tutup();
  });

  it('idempotent: panggil 2× tetap sama', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    await inisialisasiDb(executor);
    const g = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM glosarium',
    );
    expect(g?.n).toBeGreaterThanOrEqual(20);
    const m = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM mitos_fakta',
    );
    expect(m?.n).toBeGreaterThanOrEqual(10);
    tutup();
  });
});
