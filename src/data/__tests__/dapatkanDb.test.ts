// B13: dapatkanDb memoisasi janji init in-flight — pemanggil bersamaan
// berbagi satu koneksi + satu init (bukan dua koneksi + dua seed).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockBukaDb = vi.fn();
const mockInisialisasi = vi.fn();

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: (...args: unknown[]) => mockBukaDb(...args),
}));
vi.mock('../init', () => ({
  inisialisasiDb: (...args: unknown[]) => mockInisialisasi(...args),
}));

describe('dapatkanDb (B13)', () => {
  beforeEach(() => {
    vi.resetModules();
    mockBukaDb.mockReset();
    mockInisialisasi.mockReset();
    mockBukaDb.mockResolvedValue({ execAsync: vi.fn(async () => {}) });
    mockInisialisasi.mockImplementation(
      async () => new Promise<void>((selesai) => setTimeout(selesai, 20)),
    );
  });

  it('dua panggilan bersamaan berbagi satu init', async () => {
    const { dapatkanDb } = await import('../db');
    const [a, b] = await Promise.all([dapatkanDb(), dapatkanDb()]);
    expect(a).toBe(b);
    expect(mockBukaDb).toHaveBeenCalledTimes(1);
    expect(mockInisialisasi).toHaveBeenCalledTimes(1);
  });

  it('panggilan kedua sesudah init selesai tidak membuka lagi', async () => {
    const { dapatkanDb } = await import('../db');
    await dapatkanDb();
    await dapatkanDb();
    expect(mockBukaDb).toHaveBeenCalledTimes(1);
    expect(mockInisialisasi).toHaveBeenCalledTimes(1);
  });
});
