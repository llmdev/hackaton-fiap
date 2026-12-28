import type { DeviceChildDto } from '@rotininha/contracts';
import { formatTimeSaoPaulo } from '../../../shared/lib/time.ts';

/** Como cada Criança entra hoje, em uma linha, para a área do Responsável. */
export function childAccessStatus(child: DeviceChildDto): string {
  if (child.lockedUntil) return `Login pausado até ${formatTimeSaoPaulo(child.lockedUntil)}`;
  if (child.hasPattern) return child.signInWithoutPattern ? 'Desenho cadastrado; também entra sem desenho' : 'Desenho cadastrado';
  return child.signInWithoutPattern ? 'Entra sem desenho' : 'Ainda sem desenho';
}
