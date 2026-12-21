import type { ConfirmationMode, SkillLevel } from '../../task/entities/task.ts';

/**
 * Decide se a conclusão de uma Ocorrência precisa da confirmação de um Responsável.
 * - Confirmação do responsável: sempre precisa.
 * - Autônoma: nunca precisa.
 * - Por nível: precisa enquanto o nível atual da criança na Habilidade está abaixo do nível escolhido.
 *   O nível é avaliado a cada Ocorrência, no momento da conclusão.
 */
export function needsConfirmation(mode: ConfirmationMode, childLevel: SkillLevel): boolean {
  switch (mode.kind) {
    case 'guardian':
      return true;
    case 'autonomous':
      return false;
    case 'by-level':
      return childLevel < mode.level;
  }
}
