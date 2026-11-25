// T-109: pembuka tautan — wrapper tipis di atas Linking agar mudah di-mock di tes.
// Modul ini meng-import react-native, jadi perilakunya dites lewat mock di tes LayarHasil.
import { Linking } from 'react-native';

export async function bukaTautan(url: string): Promise<void> {
  await Linking.openURL(url);
}

export async function bukaDarurat(): Promise<void> {
  await bukaTautan('tel:119');
}
