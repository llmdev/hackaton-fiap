// Rotas da área do responsável: exige sessão e Família (ADR-0017). O layout vem da camada pages (ADR-0019).
import type { ReactNode } from 'react';
import { GuardianAreaLayout } from '@/pages/guardian-area';
import { requireGuardian } from '@/server/session';

export default async function Layout({ children }: { children: ReactNode }) {
  const { membership } = await requireGuardian();
  return (
    <GuardianAreaLayout person={{ name: membership.guardian.name, familyName: membership.family.name }}>{children}</GuardianAreaLayout>
  );
}
