/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/src/ui/**/*.test.{ts,tsx}'],
  setupFiles: ['./jest.setup.js'],
  resolver: './jest.resolver.js',
  // Salinan pola preset jest-expo + lucide-react-native + @noble/hashes:
  // paket-paket ini hanya menyediakan build ESM, jadi Jest harus
  // mentransform-nya (kalau tidak, komponen apa pun yang memakai Chip/ikon
  // lucide gagal dimuat di tes; AuthService gagal memuat pbkdf2).
  // Pola preset disalin verbatim dari jest-expo/jest-preset (58.0.15).
  transformIgnorePatterns: [
    'node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|lucide-react-native|@noble/hashes))',
    'node_modules/react-native-reanimated/plugin/',
    'node_modules/@react-native/babel-preset/',
  ],
  // Pola transform preset hanya mencakup .[jt]sx? — file .mjs lucide tidak
  // kena transform apa pun dan gagal dimuat mentah. Tambah babel-jest
  // untuk .mjs (digabung dengan entri preset, bukan menggantikannya).
  // Catatan: <rootDir> TIDAK diganti di dalam opsi transform, jadi pakai
  // __dirname (absolut) seperti hasil resolve preset di --showConfig.
  transform: {
    '^.+\\.mjs$': [
      'babel-jest',
      {
        root: __dirname,
        babelrcRoots: __dirname,
        babelrc: true,
        configFile: true,
        extends: `${__dirname}/babel.config.js`,
        caller: { name: 'metro', bundler: 'jest', platform: 'ios' },
      },
    ],
    // .glb/.mp4/.gif: aset biner — Jest tidak bisa parse mentah; stub jadi angka
    // (sesuai src/types/glb.d.ts + mp4.d.ts + gif.d.ts) seperti transformer aset preset.
    '^.+\\.glb$': [`${__dirname}/node_modules/jest-expo/src/preset/assetFileTransformer.js`, {}],
    '^.+\\.mp4$': [`${__dirname}/node_modules/jest-expo/src/preset/assetFileTransformer.js`, {}],
    '^.+\\.gif$': [`${__dirname}/node_modules/jest-expo/src/preset/assetFileTransformer.js`, {}],
  },
};
