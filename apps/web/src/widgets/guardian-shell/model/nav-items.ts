import type { IconName } from '@rotininha/ui-web';

export type GuardianNavId =
  | 'semana'
  | 'confirmacoes'
  | 'tarefas'
  | 'chat'
  | 'recompensas'
  | 'familia'
  | 'acessibilidade';

export interface GuardianNavItem {
  id: GuardianNavId;
  label: string;
  href: string;
  icon: IconName;
}

/** Menu da área do responsável, na ordem do protótipo (Painel). As rotas ainda sem tela chegam nas próximas issues. */
export const guardianNavItems: readonly GuardianNavItem[] = [
  { id: 'semana', label: 'Semana', href: '/semana', icon: 'calendario' },
  {
    id: 'confirmacoes',
    label: 'Confirmações',
    href: '/confirmacoes',
    icon: 'check',
  },
  { id: 'tarefas', label: 'Tarefas', href: '/tarefas', icon: 'estrela' },
  { id: 'chat', label: 'Chat', href: '/chat', icon: 'chat' },
  {
    id: 'recompensas',
    label: 'Recompensas',
    href: '/recompensas',
    icon: 'presente',
  },
  { id: 'familia', label: 'Família', href: '/familia', icon: 'familia' },
  {
    id: 'acessibilidade',
    label: 'Acessibilidade',
    href: '/acessibilidade',
    icon: 'acessibilidade',
  },
];

/** Item ativo: a rota exata ou uma sub-rota dela (`/semana/2026-12-14` ativa "Semana"). */
export function isNavItemActive(
  item: GuardianNavItem,
  pathname: string,
): boolean {
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
