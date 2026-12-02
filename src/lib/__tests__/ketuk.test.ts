// B20: log waktu ketuk → respons, supaya bisa diukur di HP (log Metro).
import { describe, expect, it, vi } from 'vitest';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';

describe('ketuk (B20)', () => {
  it('mulaiKetuk mengembalikan angka waktu', () => {
    const mulai = mulaiKetuk();
    expect(typeof mulai).toBe('number');
    expect(mulai).toBeLessThanOrEqual(Date.now());
  });

  it('catatKetuk mencatat label + selisih mdtk', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    catatKetuk('cek-kuis', Date.now() - 12);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('[ketuk] cek-kuis'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('mdtk'));
    log.mockRestore();
  });
});
