// Augmentasi tipe R3F (T-405): <mesh> boleh membawa testID agar tes Jest bisa
// menemukan mesh GLB lewat mock Canvas (yang merender mesh sebagai View).
// Di runtime, R3F hanya menyetelnya sebagai properti objek — tidak berpengaruh.
import type { ThreeElement } from '@react-three/fiber';
import type * as THREE from 'three';

declare module '@react-three/fiber' {
  interface ThreeElements {
    mesh: ThreeElement<typeof THREE.Mesh> & { testID?: string };
  }
}
