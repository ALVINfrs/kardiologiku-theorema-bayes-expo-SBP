// Lapisan SQLite (T-102, PRD §10.2/§10.3).
// SqlExecutor = antarmuka agar migrasi/seed/repository bisa dites di Node
// (adapter node:sqlite di tes; implementasi asli expo-sqlite di app).
// API mengikuti expo-sqlite SDK 58 (Context7, /expo/expo/expo_58.0.22).
import type { SQLiteDatabase } from 'expo-sqlite';

export type SqlParams = (string | number | null)[];

export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  runAsync(
    sql: string,
    params?: SqlParams,
  ): Promise<{ changes: number; lastInsertRowId: number }>;
  getAllAsync<T>(sql: string, params?: SqlParams): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlParams): Promise<T | null>;
  withTransactionAsync<T>(fn: () => Promise<T>): Promise<T>;
}

/** Adaptasi tipis atas SQLiteDatabase expo-sqlite ke SqlExecutor. */
export function buatExecutor(db: SQLiteDatabase): SqlExecutor {
  return {
    execAsync: (sql) => db.execAsync(sql),
    runAsync: (sql, params = []) => db.runAsync(sql, params),
    getAllAsync: (sql, params = []) => db.getAllAsync(sql, params),
    getFirstAsync: (sql, params = []) => db.getFirstAsync(sql, params),
    // expo-sqlite hanya mengetik withTransactionAsync sebagai
    // () => Promise<void>; nilai kembalian dibawa lewat kotak.
    withTransactionAsync: async <T>(fn: () => Promise<T>): Promise<T> => {
      const kotak: { nilai?: T } = {};
      await db.withTransactionAsync(async () => {
        kotak.nilai = await fn();
      });
      return kotak.nilai as T;
    },
  };
}

let dbTunggal: SQLiteDatabase | null = null;
// B13: janji init in-flight — pemanggil bersamaan berbagi satu init,
// bukan masing-masing membuka koneksi + menjalankan migrasi/seed sendiri.
let janjiDb: Promise<SQLiteDatabase> | null = null;

/** Buka (sekali) DB aplikasi. Dynamic import agar tes Node tidak memuat modul native. */
export async function dapatkanDb(
  nama = 'kardiologiku.db',
): Promise<SQLiteDatabase> {
  if (dbTunggal) return dbTunggal;
  if (janjiDb) return janjiDb;
  janjiDb = (async () => {
    const mulai = Date.now();
    const SQLite = await import('expo-sqlite');
    const db = await SQLite.openDatabaseAsync(nama);
    // Pragma koneksi di luar transaksi (panduan expo-sqlite SDK 58).
    await db.execAsync('PRAGMA foreign_keys = ON;');
    // Skema + seed WAJIB jalan sebelum ada query apa pun — tanpa ini DB segar
    // tidak punya tabel `users` dan gerbang sesi crash (perbaikan T-201).
    const { inisialisasiDb } = await import('./init');
    await inisialisasiDb(buatExecutor(db));
    dbTunggal = db;
    // B13: waktu init terukur — macetnya seed terlihat di log Metro.
    console.log('[db] dapatkanDb', `${Date.now() - mulai}ms`);
    return db;
  })();
  try {
    return await janjiDb;
  } catch (e) {
    // Init gagal ⇒ janji dibuang supaya percobaan berikut boleh mencoba lagi
    // (janji yang menolak tidak boleh di-cache selamanya).
    janjiDb = null;
    throw e;
  }
}
