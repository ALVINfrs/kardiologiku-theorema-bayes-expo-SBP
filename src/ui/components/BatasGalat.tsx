// Error boundary umum (B8) — pola BatasGalatGl (T-423): class component.
// Satu anak gagal ⇒ fallback lokal yang terlihat, bukan crash layar.
// Sengaja tanpa dependensi komponen lain — boundary harus tetap hidup
// walau komponen di sekitarnya rusak.
import { Component, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  WIDGET_GAGAL_ISI,
  WIDGET_GAGAL_JUDUL,
} from '../../content/strings';

interface BatasGalatProps {
  judul?: string;
  isi?: string;
  children: ReactNode;
}

export class BatasGalat extends Component<
  BatasGalatProps,
  { galat: unknown | null }
> {
  state = { galat: null as unknown | null };

  static getDerivedStateFromError(galat: unknown): { galat: unknown } {
    return { galat };
  }

  componentDidCatch(galat: unknown): void {
    console.warn('[batas-galat] komponen gagal', galat);
  }

  render(): ReactNode {
    if (this.state.galat !== null) {
      return (
        <View
          testID="batas-galat"
          accessibilityRole="alert"
          className="gap-1 rounded-card border-[1.5px] border-line bg-surface p-4"
        >
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {this.props.judul ?? WIDGET_GAGAL_JUDUL}
          </Text>
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {this.props.isi ?? WIDGET_GAGAL_ISI}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}
