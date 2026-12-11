// GERADO por libs/design-tokens/scripts/generate.ts a partir de src/tokens.json (design system "Rotininha" v1).
// NÃO EDITE À MÃO: altere o design system no claude.ai, copie o tokens.json e rode `pnpm nx run design-tokens:generate`.

export const themes = [
  {
    id: "sol",
    name: "Sol · claro"
  },
  {
    id: "sol-escuro",
    name: "Sol · escuro"
  },
  {
    id: "mar",
    name: "Mar · claro"
  },
  {
    id: "mar-escuro",
    name: "Mar · escuro"
  },
  {
    id: "bosque",
    name: "Bosque · claro"
  },
  {
    id: "bosque-escuro",
    name: "Bosque · escuro"
  },
  {
    id: "contraste",
    name: "Alto contraste · claro"
  },
  {
    id: "contraste-escuro",
    name: "Alto contraste · escuro"
  }
] as const;

export type ThemeId = (typeof themes)[number]['id'];

export const defaultThemeId: ThemeId = "sol";

export const colorsByTheme = {
  sol: {
    manha: "#F5B82E",
    "manha-soft": "#FFF1CC",
    "manha-ink": "#7A5200",
    tarde: "#EE7B4C",
    "tarde-soft": "#FDE3D6",
    "tarde-ink": "#9A3A12",
    noite: "#4B4AA8",
    "noite-soft": "#E4E3F8",
    "noite-ink": "#3B3A8C",
    success: "#25703F",
    "success-soft": "#DDF2E4",
    attention: "#8A5800",
    "attention-soft": "#FFF1CC",
    danger: "#B3261E",
    "danger-soft": "#FBE3E0",
    info: "#2559B0",
    "info-soft": "#E1EBFB",
    seed: "#376F1D",
    "seed-soft": "#E3F2D6",
    bg: "#FFF8EF",
    surface: "#FFFFFF",
    "surface-sunken": "#F7EDE0",
    line: "#EADCCB",
    "line-strong": "#8C7A68",
    ink: "#2B2233",
    "ink-muted": "#685A55",
    primary: "#C24E1C",
    "primary-hover": "#A5411A",
    "on-primary": "#FFFFFF",
    "primary-soft": "#FDE3D3",
    "primary-ink": "#8F3510",
    accent: "#1C6A82",
    "on-accent": "#FFFFFF",
    "accent-soft": "#D7EEF3",
    "accent-ink": "#145266",
    focus: "#1C6A82"
  },
  "sol-escuro": {
    manha: "#F5C451",
    "manha-soft": "#3A3016",
    "manha-ink": "#FFD978",
    tarde: "#FF9A6E",
    "tarde-soft": "#41261C",
    "tarde-ink": "#FFB896",
    noite: "#A3A2F2",
    "noite-soft": "#2A2950",
    "noite-ink": "#C3C2FA",
    success: "#74D49A",
    "success-soft": "#193826",
    attention: "#F2C14E",
    "attention-soft": "#3A3016",
    danger: "#FF8F86",
    "danger-soft": "#47201D",
    info: "#8DB6FF",
    "info-soft": "#1B2C4A",
    seed: "#A3D977",
    "seed-soft": "#22361A",
    bg: "#1C1820",
    surface: "#27212C",
    "surface-sunken": "#151217",
    line: "#3B333F",
    "line-strong": "#8F838B",
    ink: "#F8F0E7",
    "ink-muted": "#C2B5AB",
    primary: "#FF8A5B",
    "primary-hover": "#FFA27C",
    "on-primary": "#2A1206",
    "primary-soft": "#4A2A1E",
    "primary-ink": "#FFB591",
    accent: "#5CC3DB",
    "on-accent": "#0C2830",
    "accent-soft": "#163843",
    "accent-ink": "#9BDDEC",
    focus: "#5CC3DB"
  },
  mar: {
    manha: "#F5B82E",
    "manha-soft": "#FFF1CC",
    "manha-ink": "#7A5200",
    tarde: "#EE7B4C",
    "tarde-soft": "#FDE3D6",
    "tarde-ink": "#9A3A12",
    noite: "#4B4AA8",
    "noite-soft": "#E4E3F8",
    "noite-ink": "#3B3A8C",
    success: "#25703F",
    "success-soft": "#DDF2E4",
    attention: "#8A5800",
    "attention-soft": "#FFF1CC",
    danger: "#B3261E",
    "danger-soft": "#FBE3E0",
    info: "#2559B0",
    "info-soft": "#E1EBFB",
    seed: "#376F1D",
    "seed-soft": "#E3F2D6",
    bg: "#F4F8FD",
    surface: "#FFFFFF",
    "surface-sunken": "#E7EFF8",
    line: "#D3DFEC",
    "line-strong": "#6E8096",
    ink: "#172336",
    "ink-muted": "#4C5C71",
    primary: "#1F5FA8",
    "primary-hover": "#184D8A",
    "on-primary": "#FFFFFF",
    "primary-soft": "#DCE8F7",
    "primary-ink": "#164781",
    accent: "#B4441A",
    "on-accent": "#FFFFFF",
    "accent-soft": "#FDE3D6",
    "accent-ink": "#8F3510",
    focus: "#1F5FA8"
  },
  "mar-escuro": {
    manha: "#F5C451",
    "manha-soft": "#3A3016",
    "manha-ink": "#FFD978",
    tarde: "#FF9A6E",
    "tarde-soft": "#41261C",
    "tarde-ink": "#FFB896",
    noite: "#A3A2F2",
    "noite-soft": "#2A2950",
    "noite-ink": "#C3C2FA",
    success: "#74D49A",
    "success-soft": "#193826",
    attention: "#F2C14E",
    "attention-soft": "#3A3016",
    danger: "#FF8F86",
    "danger-soft": "#47201D",
    info: "#8DB6FF",
    "info-soft": "#1B2C4A",
    seed: "#A3D977",
    "seed-soft": "#22361A",
    bg: "#101925",
    surface: "#1A2534",
    "surface-sunken": "#0B121B",
    line: "#2C3A4D",
    "line-strong": "#7F90A6",
    ink: "#EAF2FB",
    "ink-muted": "#AABACC",
    primary: "#73ABF2",
    "primary-hover": "#93BFF6",
    "on-primary": "#0A1E37",
    "primary-soft": "#173152",
    "primary-ink": "#ABCDF8",
    accent: "#FF9A6E",
    "on-accent": "#2A1206",
    "accent-soft": "#41261C",
    "accent-ink": "#FFB896",
    focus: "#73ABF2"
  },
  bosque: {
    manha: "#F5B82E",
    "manha-soft": "#FFF1CC",
    "manha-ink": "#7A5200",
    tarde: "#EE7B4C",
    "tarde-soft": "#FDE3D6",
    "tarde-ink": "#9A3A12",
    noite: "#4B4AA8",
    "noite-soft": "#E4E3F8",
    "noite-ink": "#3B3A8C",
    success: "#25703F",
    "success-soft": "#DDF2E4",
    attention: "#8A5800",
    "attention-soft": "#FFF1CC",
    danger: "#B3261E",
    "danger-soft": "#FBE3E0",
    info: "#2559B0",
    "info-soft": "#E1EBFB",
    seed: "#376F1D",
    "seed-soft": "#E3F2D6",
    bg: "#F5F9F0",
    surface: "#FFFFFF",
    "surface-sunken": "#E9F0DF",
    line: "#D5E0C7",
    "line-strong": "#728368",
    ink: "#1E291B",
    "ink-muted": "#505F49",
    primary: "#2D6F42",
    "primary-hover": "#245A36",
    "on-primary": "#FFFFFF",
    "primary-soft": "#DAEEDD",
    "primary-ink": "#225433",
    accent: "#845500",
    "on-accent": "#FFFFFF",
    "accent-soft": "#FBEBC4",
    "accent-ink": "#6B4500",
    focus: "#2D6F42"
  },
  "bosque-escuro": {
    manha: "#F5C451",
    "manha-soft": "#3A3016",
    "manha-ink": "#FFD978",
    tarde: "#FF9A6E",
    "tarde-soft": "#41261C",
    "tarde-ink": "#FFB896",
    noite: "#A3A2F2",
    "noite-soft": "#2A2950",
    "noite-ink": "#C3C2FA",
    success: "#74D49A",
    "success-soft": "#193826",
    attention: "#F2C14E",
    "attention-soft": "#3A3016",
    danger: "#FF8F86",
    "danger-soft": "#47201D",
    info: "#8DB6FF",
    "info-soft": "#1B2C4A",
    seed: "#A3D977",
    "seed-soft": "#22361A",
    bg: "#131A13",
    surface: "#1D261C",
    "surface-sunken": "#0E140E",
    line: "#2F3B2D",
    "line-strong": "#7F8E7A",
    ink: "#EEF5E8",
    "ink-muted": "#B1BFA9",
    primary: "#7FCC92",
    "primary-hover": "#9BD9AA",
    "on-primary": "#0D2514",
    "primary-soft": "#1F3A26",
    "primary-ink": "#ABE1B8",
    accent: "#F2C14E",
    "on-accent": "#2A1E00",
    "accent-soft": "#3A3016",
    "accent-ink": "#FFD978",
    focus: "#7FCC92"
  },
  contraste: {
    manha: "#8A5C00",
    "manha-soft": "#FFF1CC",
    "manha-ink": "#5C3D00",
    tarde: "#A63A0F",
    "tarde-soft": "#FFE3D6",
    "tarde-ink": "#6B1D00",
    noite: "#2E2D8F",
    "noite-soft": "#E4E3F8",
    "noite-ink": "#22216E",
    success: "#005C24",
    "success-soft": "#DDF2E4",
    attention: "#5C3D00",
    "attention-soft": "#FFF1CC",
    danger: "#9A0000",
    "danger-soft": "#FFE0E0",
    info: "#0033A0",
    "info-soft": "#E5ECFF",
    seed: "#2A5C10",
    "seed-soft": "#E3F2D6",
    bg: "#FFFFFF",
    surface: "#FFFFFF",
    "surface-sunken": "#F0F0F0",
    line: "#000000",
    "line-strong": "#000000",
    ink: "#000000",
    "ink-muted": "#1F1F1F",
    primary: "#0033A0",
    "primary-hover": "#00257A",
    "on-primary": "#FFFFFF",
    "primary-soft": "#E5ECFF",
    "primary-ink": "#00257A",
    accent: "#8A2600",
    "on-accent": "#FFFFFF",
    "accent-soft": "#FFE8DE",
    "accent-ink": "#6B1D00",
    focus: "#000000"
  },
  "contraste-escuro": {
    manha: "#FFD54D",
    "manha-soft": "#2E2700",
    "manha-ink": "#FFE14D",
    tarde: "#FFAD85",
    "tarde-soft": "#3A1A0C",
    "tarde-ink": "#FFC4A6",
    noite: "#B8B7FF",
    "noite-soft": "#1E1D4A",
    "noite-ink": "#D2D1FF",
    success: "#7DFFA3",
    "success-soft": "#0C2E18",
    attention: "#FFD54D",
    "attention-soft": "#2E2700",
    danger: "#FFA3A3",
    "danger-soft": "#3A0D0D",
    info: "#A6C8FF",
    "info-soft": "#0D1F3D",
    seed: "#B5F28A",
    "seed-soft": "#15290B",
    bg: "#000000",
    surface: "#000000",
    "surface-sunken": "#141414",
    line: "#FFFFFF",
    "line-strong": "#FFFFFF",
    ink: "#FFFFFF",
    "ink-muted": "#F0F0F0",
    primary: "#FFE14D",
    "primary-hover": "#FFEB85",
    "on-primary": "#000000",
    "primary-soft": "#2E2700",
    "primary-ink": "#FFE14D",
    accent: "#7FE0FF",
    "on-accent": "#000000",
    "accent-soft": "#002D3A",
    "accent-ink": "#A6EBFF",
    focus: "#FFE14D"
  }
} as const satisfies Record<ThemeId, Record<string, string>>;

export type ColorName = keyof (typeof colorsByTheme)[ThemeId];

/** Para que serve cada cor, segundo o design system. Leia antes de escolher uma cor. */
export const colorUsage: Record<ColorName, string> = {
  manha: "Período Manhã — marcador gráfico (bolinha, faixa). Sempre acompanhado do ícone e do rótulo.",
  "manha-soft": "Fundo do cabeçalho/faixa da Manhã. Texto: ink ou manha-ink.",
  "manha-ink": "Texto/ícone sobre manha-soft.",
  tarde: "Período Tarde — marcador gráfico.",
  "tarde-soft": "Fundo da Tarde. Texto: ink ou tarde-ink.",
  "tarde-ink": "Texto/ícone sobre tarde-soft.",
  noite: "Período Noite — marcador gráfico (≥3:1 sobre surface).",
  "noite-soft": "Fundo da Noite. Texto: ink ou noite-ink.",
  "noite-ink": "Texto/ícone sobre noite-soft.",
  success: "Concluída / confirmada. Texto legível sobre surface e success-soft.",
  "success-soft": "Fundo do status Concluída.",
  attention: "Aguardando confirmação / pra depois. Nunca é punição (RN01). Legível sobre surface e attention-soft.",
  "attention-soft": "Fundo dos status de espera.",
  danger: "Somente erros do sistema e de formulário (ex.: senha inválida). Nunca para tarefa não feita.",
  "danger-soft": "Fundo de mensagens de erro.",
  info: "Informação neutra, pedidos de ajuda na central do responsável.",
  "info-soft": "Fundo de avisos informativos.",
  seed: "Sementes (pontos da loja de trocas). Legível sobre surface e seed-soft.",
  "seed-soft": "Fundo do chip de sementes.",
  bg: "Fundo da página/tela.",
  surface: "Cartões, painéis, folhas e campos.",
  "surface-sunken": "Áreas rebaixadas: trilhos de progresso, fundo de listas, teclado do PIN.",
  line: "Divisórias e bordas decorativas (não usar como única borda de controle).",
  "line-strong": "Borda de campos, chips e controles (≥3:1 sobre bg e surface).",
  ink: "Texto principal sobre bg, surface, surface-sunken e todos os *-soft.",
  "ink-muted": "Texto de apoio (dicas, horários, legendas) sobre bg, surface e surface-sunken.",
  primary: "Cor da marca na paleta ativa: botão principal, item selecionado, links. Texto primary é legível sobre bg e surface.",
  "primary-hover": "Hover/pressionado do botão principal.",
  "on-primary": "Texto e ícones sobre primary e primary-hover.",
  "primary-soft": "Fundo suave de destaque: tarefa em foco, item selecionado.",
  "primary-ink": "Texto sobre primary-soft.",
  accent: "Cor de apoio da paleta: ações secundárias, abas, gráficos. Legível sobre surface.",
  "on-accent": "Texto sobre accent.",
  "accent-soft": "Fundo suave de apoio.",
  "accent-ink": "Texto sobre accent-soft.",
  focus: "Anel de foco do teclado (2px + 2px de respiro). ≥3:1 sobre bg e surface."
};

export const shadowsByTheme = {
  sol: {
    "shadow-1": "0 1px 2px rgba(43,34,51,0.08), 0 2px 8px rgba(43,34,51,0.06)",
    "shadow-2": "0 6px 24px rgba(43,34,51,0.14)"
  },
  "sol-escuro": {
    "shadow-1": "0 1px 2px rgba(0,0,0,0.5)",
    "shadow-2": "0 6px 24px rgba(0,0,0,0.6)"
  },
  mar: {
    "shadow-1": "0 1px 2px rgba(43,34,51,0.08), 0 2px 8px rgba(43,34,51,0.06)",
    "shadow-2": "0 6px 24px rgba(43,34,51,0.14)"
  },
  "mar-escuro": {
    "shadow-1": "0 1px 2px rgba(0,0,0,0.5)",
    "shadow-2": "0 6px 24px rgba(0,0,0,0.6)"
  },
  bosque: {
    "shadow-1": "0 1px 2px rgba(43,34,51,0.08), 0 2px 8px rgba(43,34,51,0.06)",
    "shadow-2": "0 6px 24px rgba(43,34,51,0.14)"
  },
  "bosque-escuro": {
    "shadow-1": "0 1px 2px rgba(0,0,0,0.5)",
    "shadow-2": "0 6px 24px rgba(0,0,0,0.6)"
  },
  contraste: {
    "shadow-1": "none",
    "shadow-2": "none"
  },
  "contraste-escuro": {
    "shadow-1": "none",
    "shadow-2": "none"
  }
} as const satisfies Record<ThemeId, Record<string, string>>;

export type ShadowName = keyof (typeof shadowsByTheme)[ThemeId];

/** Espaçamento em px (grade de 4px). */
export const spacing = {
  "space-1": 4,
  "space-2": 8,
  "space-3": 12,
  "space-4": 16,
  "space-5": 24,
  "space-6": 32,
  "space-7": 48,
  "space-8": 64
} as const;

export type SpacingName = keyof typeof spacing;

/** Raios em px. */
export const radius = {
  "radius-sm": 8,
  "radius-md": 14,
  "radius-lg": 20,
  "radius-xl": 28,
  "radius-pill": 999
} as const;

export type RadiusName = keyof typeof radius;

/** Tamanhos em px: áreas de toque e ícones. */
export const size = {
  "target-min": 48,
  "target-kid": 64,
  "icon-sm": 20,
  "icon-md": 24,
  "icon-lg": 40,
  "icon-xl": 72
} as const;

export type SizeName = keyof typeof size;

export const scaleUsage: Record<SpacingName | RadiusName | SizeName | ShadowName, string> = {
  "space-1": "Ícone ↔ texto colado; ajustes finos.",
  "space-2": "Gap entre ícone e rótulo; entre chips.",
  "space-3": "Padding de chips e campos (vertical).",
  "space-4": "Padding de cartões compactos; gap de listas.",
  "space-5": "Padding de cartões e de tela no mobile.",
  "space-6": "Separação entre blocos/seções.",
  "space-7": "Respiro de páginas no web.",
  "space-8": "Topo de telas de destaque (Modo Foco).",
  "radius-sm": "Chips, tags de status, campos pequenos.",
  "radius-md": "Botões e campos.",
  "radius-lg": "Cartões de tarefa e recompensa.",
  "radius-xl": "Folhas (bottom sheets), cartão em destaque do Meu dia.",
  "radius-pill": "Pílulas, barras de progresso, avatar, sementes.",
  "target-min": "Menor área de toque/clique de qualquer controle (web e mobile).",
  "target-kid": "Botões principais do app da criança (Começar, Pronto, Preciso de ajuda).",
  "icon-sm": "Ícone em chips e tags.",
  "icon-md": "Ícone padrão em botões e listas.",
  "icon-lg": "Ícone de tarefa nos cartões.",
  "icon-xl": "Ícone da tarefa em destaque e do passo atual.",
  "shadow-1": "Cartões sobre bg.",
  "shadow-2": "Folhas, menus e a tarefa em destaque."
};

/** Pilhas de fonte do design system, por papel. */
export const fontFamilies = {
  display: "Poppins, \"Trebuchet MS\", system-ui, sans-serif",
  sans: "Nunito, \"Segoe UI\", system-ui, sans-serif",
  leitura: "Lexend, Verdana, system-ui, sans-serif"
} as const;

export type FontRole = keyof typeof fontFamilies;

/** Arquivos de fonte entregues com o design system (em libs/design-tokens/fonts). */
export const fontFiles = [
  {
    family: "Poppins",
    file: "Poppins-Medium.ttf",
    weight: "500"
  },
  {
    family: "Poppins",
    file: "Poppins-Bold.ttf",
    weight: "700"
  }
] as const;

export const typeStyles = {
  display: {
    group: "Títulos",
    family: "display",
    fontSizeRem: 2.5,
    lineHeight: 1.1,
    fontWeight: 700,
    letterSpacingEm: -0.01,
    usage: "Saudação do Meu dia e números grandes. Uma vez por tela."
  },
  "title-1": {
    group: "Títulos",
    family: "display",
    fontSizeRem: 1.75,
    lineHeight: 1.2,
    fontWeight: 700,
    letterSpacingEm: 0,
    usage: "Título da tarefa em destaque e de páginas."
  },
  "title-2": {
    group: "Títulos",
    family: "display",
    fontSizeRem: 1.375,
    lineHeight: 1.3,
    fontWeight: 700,
    letterSpacingEm: 0,
    usage: "Seções, cabeçalho dos períodos, títulos de cartão."
  },
  "title-3": {
    group: "Títulos",
    family: "display",
    fontSizeRem: 1.125,
    lineHeight: 1.35,
    fontWeight: 500,
    letterSpacingEm: 0,
    usage: "Subtítulos e títulos de cartões compactos."
  },
  number: {
    group: "Títulos",
    family: "display",
    fontSizeRem: 1.5,
    lineHeight: 1.1,
    fontWeight: 700,
    letterSpacingEm: 0,
    usage: "Sementes, cronômetro, contadores."
  },
  "body-lg": {
    group: "Texto",
    family: "sans",
    fontSizeRem: 1.125,
    lineHeight: 1.55,
    fontWeight: 600,
    letterSpacingEm: 0,
    usage: "Texto padrão do app da criança."
  },
  body: {
    group: "Texto",
    family: "sans",
    fontSizeRem: 1,
    lineHeight: 1.55,
    fontWeight: 500,
    letterSpacingEm: 0,
    usage: "Texto padrão do painel web do responsável."
  },
  label: {
    group: "Texto",
    family: "sans",
    fontSizeRem: 1,
    lineHeight: 1.25,
    fontWeight: 800,
    letterSpacingEm: 0,
    usage: "Botões, abas, rótulos de campo."
  },
  caption: {
    group: "Texto",
    family: "sans",
    fontSizeRem: 0.875,
    lineHeight: 1.4,
    fontWeight: 600,
    letterSpacingEm: 0,
    usage: "Horários, dicas, metadados. Nunca menor que isso."
  }
} as const satisfies Record<
  string,
  { group: string; family: FontRole; fontSizeRem: number; lineHeight: number; fontWeight: number; letterSpacingEm: number; usage: string }
>;

export type TypeStyleName = keyof typeof typeStyles;
