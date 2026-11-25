const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// T-400: GLB (model 3D jantung) harus dikenali Metro sebagai aset.
config.resolver.assetExts.push('glb');

// T-400: three@0.187 menjadikan `three.cjs` sekadar shim yang memanggil
// `process.emitWarning` (API Node, undefined di Hermes) — sekadar
// `require('three')` (dipakai @react-three/fiber) langsung throw
// `TypeError: undefined is not a function` di `three.cjs:12:20` dan
// aplikasi crash saat startup (expo-router memuat semua rute).
// Arahkan semua `require('three')` ke build ESM-nya; jangan patch node_modules.
const threeEsm = path.join(__dirname, 'node_modules/three/build/three.module.js');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return { filePath: threeEsm, type: 'sourceFile' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
