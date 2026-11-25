// Augmentasi tipe Skia (T-413): <Path> boleh membawa testID agar tes Jest
// bisa menemukan path kisi/kalibrasi lewat mock (yang merender Path sebagai
// View). Di runtime, Skia mengabaikan prop yang tidak dikenal.
export {};

declare module '@shopify/react-native-skia' {
  interface PathProps {
    testID?: string;
  }
}
