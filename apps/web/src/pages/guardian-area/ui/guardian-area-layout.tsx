import type { ReactNode } from 'react';
import { GuardianShell } from '@/widgets/guardian-shell';

/**
 * Layout de todas as telas do responsável. Quando houver login (ADR-0017), é aqui que a sessão
 * será exigida e os contadores do menu (confirmações, chat) serão buscados.
 */
export function GuardianAreaLayout({ children }: { children: ReactNode }) {
  return <GuardianShell>{children}</GuardianShell>;
}
