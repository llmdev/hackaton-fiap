import type { DayItemDto } from '@rotininha/contracts';
import { isIconName, type IconName } from '@rotininha/design-tokens';

/** Tom da etiqueta de estado, com os nomes do `StatusTag` do design system. */
export type StatusTone = 'pending' | 'active' | 'waiting' | 'done' | 'neutral' | 'late';

export interface StatusView {
  readonly label: string;
  readonly tone: StatusTone;
}

const STATUS: Record<DayItemDto['status'], StatusView> = {
  pending: { label: 'Para fazer', tone: 'pending' },
  'in-progress': { label: 'Fazendo agora', tone: 'active' },
  paused: { label: 'Pausada', tone: 'active' },
  'awaiting-confirmation': { label: 'Esperando o ok', tone: 'waiting' },
  completed: { label: 'Feita', tone: 'done' },
  confirmed: { label: 'Feita', tone: 'done' },
  'not-done': { label: 'Fica para outro dia', tone: 'neutral' },
};

/**
 * Etiquetas de um item do dia. "Atrasada" é só um aviso (spec 001): aparece junto do estado, sem trocá-lo,
 * e nunca fala em perda.
 */
export function statusViews(item: Pick<DayItemDto, 'status' | 'late'>): StatusView[] {
  const views = [STATUS[item.status]];
  if (item.late) views.push({ label: 'Atrasada', tone: 'late' });
  return views;
}

export function isDone(item: Pick<DayItemDto, 'status'>): boolean {
  return item.status === 'completed' || item.status === 'confirmed';
}

/** O ícone da Tarefa, se for um dos ícones do DS; senão, a estrela. */
export function taskIcon(icon: string): IconName {
  return isIconName(icon) ? icon : 'estrela';
}

/** "07:30 às 07:45", ou nada quando a Tarefa não tem horário. */
export function scheduleLabel(schedule: DayItemDto['schedule']): string | null {
  return schedule ? `${schedule.start} às ${schedule.end}` : null;
}

/** "1 semente" ou "3 sementes". */
export function seedsLabel(seeds: number): string {
  return seeds === 1 ? '1 semente' : `${seeds} sementes`;
}
