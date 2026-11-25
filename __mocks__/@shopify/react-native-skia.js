// Manual mock @shopify/react-native-skia untuk Jest (T-306).
// Diletakkan di __mocks__ root agar Jest memakainya OTOMATIS untuk modul
// node_modules — tanpa jest.mock() di setupFiles. Itu penting: factory
// jest.mock() tidak boleh me-require('react-native') (plugin babel
// css-interop menulis ulangnya menjadi rujukan `_ReactNativeCSSInterop`
// yang tidak ada di dalam factory — terbukti gagal di jest.setup.js).
// Setup resmi Skia (CanvasKit WASM + testEnvironment khusus) terlalu berat
// untuk repo ini; mock manual cukup: komponen hanya butuh
// Canvas/Path/Line/Skia.Path.MakeFromSVGString. Mock meneruskan prop ke
// View agar tes bisa memeriksa path/start/end.
const { View } = require('react-native');
const React = require('react');

function wadah(props, testIDBawaan, teruskanStyle) {
  return React.createElement(
    View,
    {
      testID: props.testID ?? testIDBawaan,
      path: props.path,
      color: props.color,
      strokeWidth: props.strokeWidth,
      start: props.start,
      end: props.end,
      ...(teruskanStyle ? { style: props.style } : {}),
    },
    props.children,
  );
}

module.exports = {
  __esModule: true,
  Canvas: (props) => wadah(props, 'skia-canvas', true),
  Path: (props) => wadah(props, 'skia-path', false),
  Line: (props) => wadah(props, 'skia-line', false),
  Skia: {
    Path: {
      MakeFromSVGString: (svg) => svg,
    },
  },
};
