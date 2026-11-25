import { KelolaPengguna } from '../../src/ui/components/KelolaPengguna';
import { RequireRole } from '../../src/ui/components/RequireRole';

export default function Layar() {
  return (
    <RequireRole peran={['admin']}>
      <KelolaPengguna />
    </RequireRole>
  );
}
