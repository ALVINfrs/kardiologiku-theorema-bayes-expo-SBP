import { LayarPlaceholder } from '../../src/ui/components/LayarPlaceholder';
import { RequireRole } from '../../src/ui/components/RequireRole';

export default function Layar() {
  return (
    <RequireRole peran={['admin']}>
      <LayarPlaceholder judul="Pengguna" />
    </RequireRole>
  );
}
