// Augmentasi tipe R3F (T-405): <mesh> boleh membawa testID agar tes Jest bisa
// menemukan mesh GLB lewat mock Canvas (yang merender mesh sebagai View).
// Di runtime, R3F hanya menyetelnya sebagai properti objek — tidak berpengaruh.
import type { ThreeElement } from '@react-three/fiber';
import type * as THREE from 'three';

declare module '@react-three/fiber' {
  interface ThreeElements {
    mesh: ThreeElement<typeof THREE.Mesh> & { testID?: string };
    // T-426: testID pada lampu + latar scene (pola yang sama seperti mesh).
    directionalLight: ThreeElement<typeof THREE.DirectionalLight> & {
      testID?: string;
    };
    // T-431: testID pada ambient light (pola yang sama).
    ambientLight: ThreeElement<typeof THREE.AmbientLight> & {
      testID?: string;
    };
    color: ThreeElement<typeof THREE.Color> & { testID?: string };
  }
}
