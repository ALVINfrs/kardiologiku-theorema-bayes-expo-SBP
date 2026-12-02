// B22: pengacak yang tidak mematikan startup bila modul native
// expo-crypto hilang di Expo Go HP (crash 2 Des 21:26 WIB:
// "Cannot find native module 'ExpoCrypto'" — import statis di 5
// service membuat satu modul hilang = redbox seluruh app saat
// expo-router memvalidasi route). expo-crypto dimuat MALAS di sini
// (require di try/catch — requireNativeModule di ExpoCrypto.js:2
// melempar saat modul pertama kali di-require, bukan saat file ini
// di-import; preseden require() di dalam fungsi: videoAset.ts).
// Tangga fallback: (1) native getRandomBytes, (2) globalThis.crypto
// .getRandomValues (WebCrypto — bila Hermes menyediakannya; DEC-50
// sempat memeriksa keberadaannya di HP), (3) Math.random (unik —
// cukup untuk id; darurat untuk salt, lihat DEC-80). Hasil muat
// di-memo.
type PengacakNative = { getRandomBytes: (n: number) => Uint8Array };

let kripto: PengacakNative | null | undefined;

function muatKripto(): PengacakNative | null {
  if (kripto !== undefined) return kripto;
  try {
    const req = typeof require === 'function' ? require : null;
    if (!req) throw new Error('require tidak tersedia');
    const mod = req('expo-crypto') as {
      getRandomBytes?: (n: number) => Uint8Array;
      default?: { getRandomBytes?: (n: number) => Uint8Array };
    };
    // Bentuk ESM-namespace (mis. mock Vitest) menaruh ekspor di .default.
    const ambil = mod?.getRandomBytes ?? mod?.default?.getRandomBytes;
    kripto = typeof ambil === 'function' ? { getRandomBytes: ambil } : null;
  } catch {
    kripto = null;
    console.warn('[acak] expo-crypto tidak tersedia — pakai fallback JS');
  }
  return kripto;
}

function acakJs(n: number): Uint8Array {
  const keluar = new Uint8Array(n);
  const kriptoGlobal = (
    globalThis as {
      crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array };
    }
  ).crypto;
  if (typeof kriptoGlobal?.getRandomValues === 'function') {
    kriptoGlobal.getRandomValues(keluar);
    return keluar;
  }
  for (let i = 0; i < n; i++) {
    keluar[i] = Math.floor(Math.random() * 256);
  }
  return keluar;
}

/** n byte acak — native bila ada, fallback JS bila modul hilang. */
export function acakByte(n: number): Uint8Array {
  const k = muatKripto();
  if (k) return k.getRandomBytes(n);
  return acakJs(n);
}
