// T-501: mitos & fakta ≥ 10 item; tiap item punya pernyataan +
// penjelasan tak kosong dan sumberId yang ada (di KB.acuan atau
// SUMBER_TAMBAHAN). Vitest (modul murni).
import { describe, expect, it } from 'vitest';
import { MITOS_FAKTA } from '../mitos';
import { SUMBER_TAMBAHAN } from '../sumberTambahan';
import { KB } from '../../knowledge/seed';

describe('MITOS_FAKTA (T-501)', () => {
  it('berisi ≥ 10 item', () => {
    expect(MITOS_FAKTA.length).toBeGreaterThanOrEqual(10);
  });

  it('id unik; pernyataan + penjelasan tak kosong; sumberId ada', () => {
    const sumberAda = new Set([
      ...Object.keys(KB.acuan),
      ...SUMBER_TAMBAHAN.map((s) => s.id),
    ]);
    const ids = MITOS_FAKTA.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MITOS_FAKTA) {
      expect(m.pernyataan.trim().length).toBeGreaterThan(0);
      expect(m.penjelasan.trim().length).toBeGreaterThan(0);
      expect(typeof m.benar).toBe('boolean');
      expect(sumberAda.has(m.sumberId), `sumber ${m.sumberId} tidak ada`).toBe(true);
    }
  });
});
