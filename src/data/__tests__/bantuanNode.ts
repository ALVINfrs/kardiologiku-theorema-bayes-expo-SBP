// Helper tes (T-102): adapter node:sqlite (in-memory) ke SqlExecutor.
// Hanya dipakai tes Vitest — tidak pernah di-import kode aplikasi.
import { DatabaseSync } from 'node:sqlite';
import type { SqlExecutor, SqlParams } from '../db';

export function buatDbMemori(): { executor: SqlExecutor; tutup: () => void } {
  const db = new DatabaseSync(':memory:');
  const executor: SqlExecutor = {
    execAsync: async (sql: string) => {
      db.exec(sql);
    },
    runAsync: async (sql: string, params: SqlParams = []) => {
      const info = db.prepare(sql).run(...params);
      return { changes: Number(info.changes), lastInsertRowId: Number(info.lastInsertRowid) };
    },
    getAllAsync: async <T>(sql: string, params: SqlParams = []): Promise<T[]> =>
      db.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T>(sql: string, params: SqlParams = []): Promise<T | null> =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
    withTransactionAsync: async <T>(fn: () => Promise<T>): Promise<T> => {
      db.exec('BEGIN');
      try {
        const hasil = await fn();
        db.exec('COMMIT');
        return hasil;
      } catch (galat) {
        db.exec('ROLLBACK');
        throw galat;
      }
    },
  };
  return { executor, tutup: () => db.close() };
}
