// Repository setelan (T-103): key-value di tabel `setelan`.
import type { SqlExecutor } from '../db';

export class SetelanRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async baca(kunci: string): Promise<string | null> {
    const baris = await this.ex.getFirstAsync<{ value: string }>(
      'SELECT value FROM setelan WHERE key = ?',
      [kunci],
    );
    return baris?.value ?? null;
  }

  async tulis(kunci: string, nilai: string): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO setelan (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [kunci, nilai],
    );
  }
}
