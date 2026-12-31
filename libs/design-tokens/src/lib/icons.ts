// Desenhos dos 24 ícones do design system Rotininha (grade de 24 px, traço de 2 px, cor do texto).
// Copiados do DS e compartilhados pelas libs de UI (ADR-0031): ui-web e ui-mobile só renderizam.
// O conteúdo de cada ícone é o miolo de um <svg viewBox="0 0 24 24">, nunca vindo do usuário.
export const iconPaths = {
  manha: "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4\"/>",
  tarde: "<path d=\"M6 16a6 6 0 0 1 12 0\"/><path d=\"M3 20h18M12 5v3M4.9 9.9l1.4 1.4M19.1 9.9l-1.4 1.4\"/>",
  noite: "<path d=\"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z\"/>",
  check: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>",
  ajuda: "<path d=\"M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V17h0.5A2.5 2.5 0 0 1 4 14.5z\"/><path d=\"M10 8.8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4\"/><path d=\"M12 14.2h.01\"/>",
  timer: "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l2.5 2.5M9.5 2.5h5\"/>",
  semente: "<path d=\"M12 20v-7\"/><path d=\"M12 13c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z\"/><path d=\"M12 15c0-3-2.3-5-5.5-5 0 3 2.3 5 5.5 5z\"/>",
  estrela: "<path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/>",
  presente: "<rect x=\"3.5\" y=\"8.5\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5M12 8.5v12\"/><path d=\"M12 8.5C10.5 5 7 4.5 7 6.5S10 8.5 12 8.5zM12 8.5c1.5-3.5 5-4 5-2s-3 2-5 2z\"/>",
  foco: "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/><circle cx=\"12\" cy=\"12\" r=\"1\" fill=\"currentColor\"/>",
  escolha: "<rect x=\"3\" y=\"6\" width=\"5\" height=\"12\" rx=\"1.5\"/><rect x=\"9.5\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"/><rect x=\"16\" y=\"6\" width=\"5\" height=\"12\" rx=\"1.5\"/>",
  calendario: "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"2.5\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/>",
  chat: "<path d=\"M20 11.5a7.5 7 0 0 1-10.6 6.4L4 19.5l1.6-4.2A7 7 0 0 1 4.5 11.5 7.5 7 0 0 1 20 11.5z\"/>",
  escola: "<path d=\"M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 0 4 21z\"/><path d=\"M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 1 20 21z\"/>",
  casa: "<path d=\"M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15V15h-6v5.5H5.5A1.5 1.5 0 0 1 4 19z\"/>",
  cadeado: "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2.5\"/><path d=\"M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2\"/>",
  acessibilidade: "<circle cx=\"12\" cy=\"4.5\" r=\"1.8\"/><path d=\"M5 8.5c2.3.8 4.6 1.2 7 1.2s4.7-.4 7-1.2M12 9.7V14m0 0-3 6.5M12 14l3 6.5\"/>",
  familia: "<circle cx=\"8\" cy=\"7\" r=\"2.8\"/><circle cx=\"17\" cy=\"9\" r=\"2.2\"/><path d=\"M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h1A4.5 4.5 0 0 1 13 18.5V20M14.5 20v-1a3.5 3.5 0 0 1 3.5-3.5h0a3.5 3.5 0 0 1 3 1.7\"/>",
  mais: "<path d=\"M12 5v14M5 12h14\"/>",
  seta: "<path d=\"M5 12h14M13 6l6 6-6 6\"/>",
  play: "<path d=\"M8 5.5v13l10.5-6.5z\"/>",
  pausa: "<path d=\"M9 5.5v13M15 5.5v13\"/>",
  som: "<path d=\"M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11\"/>",
  alerta: "<path d=\"M12 4 2.8 19.5h18.4z\"/><path d=\"M12 10v4.5M12 17h.01\"/>",
} as const;

export type IconName = keyof typeof iconPaths;

export const iconNames = Object.keys(iconPaths) as IconName[];

/** Confere se um texto (ex.: o ícone de uma Tarefa) é o nome de um ícone do DS. */
export function isIconName(value: string): value is IconName {
  return Object.hasOwn(iconPaths, value);
}
