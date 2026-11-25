// Penjaga peran (T-204, PRD §4.1/§7.1): render children hanya bila peran
// sesi saat ini ada di daftar yang diizinkan; selain itu alihkan.
// Peran sesi: pengguna?.role; tamu (atau tanpa sesi) ⇒ 'tamu' (paling
// terbatas). Role = pembatas tampilan, bukan keamanan server.
import type { ReactNode } from 'react';
import { Redirect, type Href } from 'expo-router';
import type { Peran } from '../../lib/rbac';
import { useSesi } from '../../store/sesi';

export function RequireRole({
  peran,
  ke = '/(tabs)',
  children,
}: {
  peran: Peran[];
  ke?: Href;
  children: ReactNode;
}) {
  const pengguna = useSesi((s) => s.pengguna);
  const peranSesi: Peran = pengguna ? pengguna.role : 'tamu';
  if (!peran.includes(peranSesi)) {
    return <Redirect href={ke} />;
  }
  return <>{children}</>;
}
