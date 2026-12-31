/** Rotas do Expo Router que o menu já alcança. Acrescente aqui cada tela nova do menu. */
export type MenuRoute = '/meu-dia' | '/preferencias';

/** Destino do menu principal da criança, na ordem do protótipo (MeuDia). */
export interface MenuDestination {
  label: string;
  /** Sem rota, a tela ainda não existe e o item aparece como "Em breve". */
  href?: MenuRoute;
}

export const childMenu: readonly MenuDestination[] = [
  { label: 'Meu dia', href: '/meu-dia' },
  { label: 'Sessão de foco' },
  { label: 'Loja de trocas' },
  { label: 'Conversa' },
  { label: 'Cores e som', href: '/preferencias' },
];
