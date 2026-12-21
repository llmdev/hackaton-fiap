import type { ReactNode } from 'react';
import { SignOutButton } from '@/features/sign-out';
import { GuardianShell } from '@/widgets/guardian-shell';

export interface GuardianAreaLayoutProps {
  children: ReactNode;
  /** Responsável da sessão; a rota só renderiza este layout depois de exigir a sessão (requireGuardian). */
  person: { name: string; familyName: string };
}

/** Layout de todas as telas do responsável. Os contadores do menu (confirmações, chat) chegam com as próximas issues. */
export function GuardianAreaLayout({ children, person }: GuardianAreaLayoutProps) {
  return (
    <GuardianShell person={person} accountActions={<SignOutButton />}>
      {children}
    </GuardianShell>
  );
}
