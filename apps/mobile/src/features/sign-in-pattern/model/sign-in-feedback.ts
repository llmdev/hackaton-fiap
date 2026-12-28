import type { PatternGridStatus } from '@rotininha/ui-mobile';
import { formatTimeSaoPaulo } from '../../../shared/lib/time.ts';

/** O que a grade mostra depois de uma tentativa de login por padrão. Nunca culpa a Criança (RN01). */
export interface SignInFeedback {
  readonly status: PatternGridStatus;
  readonly message: string;
}

export const idleFeedback: SignInFeedback = { status: 'idle', message: 'Desenhe o seu caminho' };

export function lockedFeedback(lockedUntil: string): SignInFeedback {
  return { status: 'locked', message: `Vamos dar uma pausa. Às ${formatTimeSaoPaulo(lockedUntil)} você tenta de novo, ou chame um responsável.` };
}

/** Resposta para cada código de erro do servidor. */
export function feedbackFor(code: string, lockedUntil: string | null, fallback: string): SignInFeedback {
  if (code === 'pattern.locked' && lockedUntil) return lockedFeedback(lockedUntil);
  if (code === 'pattern.wrong') return { status: 'retry', message: 'Ops, não foi esse. Vamos tentar de novo?' };
  return { status: 'retry', message: fallback };
}
