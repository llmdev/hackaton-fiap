import type { Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';

/**
 * Chave de idempotência da decisão do Responsável sobre um ciclo de conclusão (confirmar ou pedir revisão).
 * Dois responsáveis agindo ao mesmo tempo no mesmo ciclo: só a primeira decisão vale. Depois de uma
 * revisão, a criança conclui de novo, `attempt` muda e o novo ciclo aceita uma nova decisão.
 */
export function decisionKey(occurrence: Occurrence): string {
  return `occurrence.decision:${occurrence.id}:${occurrence.attempt}`;
}
