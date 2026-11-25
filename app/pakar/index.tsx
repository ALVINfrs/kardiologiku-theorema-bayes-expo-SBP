import { LayarPlaceholder } from '../../src/ui/components/LayarPlaceholder';
import { RequireRole } from '../../src/ui/components/RequireRole';

export default function Layar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarPlaceholder judul="Mode Pakar" />
    </RequireRole>
  );
}
