// Error boundary untuk Canvas R3F (T-423) — GL tak tersedia di perangkat
// (mockup #glError: `new THREE.WebGLRenderer()` throw; log HP Alvin:
// "GL is currently not available") → panggil onGalat agar HeartView
// beralih ke 2D + banner. Error boundary HARUS class component — React
// tidak menyediakan hook untuk ini. Async GL-failure (setelah mount)
// best-effort: boundary hanya menangkap throw saat render/lifecycle.
import { Component, type ReactNode } from 'react';

interface BatasGalatGlProps {
  onGalat: (galat: unknown) => void;
  children: ReactNode;
}

export class BatasGalatGl extends Component<BatasGalatGlProps, { galat: unknown | null }> {
  state = { galat: null as unknown | null };

  static getDerivedStateFromError(galat: unknown): { galat: unknown } {
    return { galat };
  }

  componentDidCatch(galat: unknown): void {
    console.warn('[simulasi-3d] GL tidak tersedia', galat);
    this.props.onGalat(galat);
  }

  render(): ReactNode {
    if (this.state.galat !== null) return null;
    return this.props.children;
  }
}
