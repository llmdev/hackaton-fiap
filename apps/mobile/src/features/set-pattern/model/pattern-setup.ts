// Passos do cadastro do Padrão de desenho: desenhar, desenhar de novo igual, salvar (protótipo RespAparelho).

export type PatternSetupStep = 'draw' | 'confirm' | 'mismatch' | 'saving' | 'saved';

export interface PatternSetupState {
  readonly step: PatternSetupStep;
  readonly first: readonly number[] | null;
}

export const initialPatternSetup: PatternSetupState = { step: 'draw', first: null };

/** Próximo passo depois de um desenho. `save` vem preenchido quando os dois desenhos batem. */
export function afterDrawing(state: PatternSetupState, points: readonly number[]): PatternSetupState & { save: readonly number[] | null } {
  if (state.step === 'draw' || state.step === 'mismatch') return { step: 'confirm', first: points, save: null };
  if (state.step === 'confirm') {
    const same = state.first !== null && state.first.length === points.length && state.first.every((point, i) => point === points[i]);
    return same ? { step: 'saving', first: state.first, save: points } : { step: 'mismatch', first: null, save: null };
  }
  return { ...state, save: null };
}

export function stepText(step: PatternSetupStep, nickname: string): string {
  switch (step) {
    case 'draw':
      return 'Desenhe um caminho ligando pelo menos 4 pontos.';
    case 'confirm':
      return 'Agora desenhe o mesmo caminho de novo.';
    case 'mismatch':
      return 'Os dois desenhos ficaram diferentes. Vamos começar de novo.';
    case 'saving':
      return 'Salvando o desenho…';
    case 'saved':
      return `Desenho salvo. ${nickname} já pode entrar com ele.`;
  }
}
