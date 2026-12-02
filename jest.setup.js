// Setup Jest untuk komponen UI (src/ui).
// Reanimated 4 + Worklets butuh mock JS agar tidak memuat modul native.
// Urutan penting: mock worklets dulu, karena mock reanimated mengimpor
// nilai dari index reanimated yang memuat worklets.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

// T-432: Jest jalan di Node — tanpa HermesInternal (__DEV__ true), HeartView
// mengira Debug Remote JS aktif dan selalu render 2D + banner. Tes Jest
// memodelkan perangkat Hermes normal; tes T-432 yang mensimulasikan
// remote debugging menghapus properti ini sendiri di dalam tesnya.
globalThis.HermesInternal = {};
