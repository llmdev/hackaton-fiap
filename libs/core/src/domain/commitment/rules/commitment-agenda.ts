import { addDays, type CalendarDate, datesBetween } from '../../shared/calendar-date.ts';
import { PERIODS } from '../../task/entities/task.ts';
import { type Commitment, commitmentOccursOn, type CommitmentType, isForChild } from '../entities/commitment.ts';

/** Um Compromisso numa data da agenda de uma Criança. */
export interface ScheduledCommitment {
  readonly date: CalendarDate;
  readonly commitment: Commitment;
}

/** Quantos dias depois de hoje o "Vem aí" olha (antecedência fixa, spec 003). */
export const UPCOMING_DAYS = 3;
/** Tipos que entram no "Vem aí": Provas e Entregas. Eventos aparecem só no dia. */
export const UPCOMING_TYPES: readonly CommitmentType[] = ['exam', 'due'];

/**
 * Ordem da linha do tempo: por data e período; dentro do período, os sem horário no topo,
 * depois os com horário pela hora de início; empate pelo título.
 */
function compareScheduled(a: ScheduledCommitment, b: ScheduledCommitment): number {
  const timeA = a.commitment.time?.start ?? '';
  const timeB = b.commitment.time?.start ?? '';
  return (
    a.date.localeCompare(b.date) ||
    PERIODS.indexOf(a.commitment.period) - PERIODS.indexOf(b.commitment.period) ||
    timeA.localeCompare(timeB) ||
    a.commitment.title.localeCompare(b.commitment.title, 'pt-BR')
  );
}

/** Os Compromissos da Criança em cada dia de `from` a `to` (inclusive), na ordem da linha do tempo. */
export function commitmentsForChild(
  commitments: readonly Commitment[],
  childId: string,
  from: CalendarDate,
  to: CalendarDate,
): ScheduledCommitment[] {
  const mine = commitments.filter((commitment) => isForChild(commitment, childId));
  const scheduled: ScheduledCommitment[] = [];
  for (const date of datesBetween(from, to)) {
    for (const commitment of mine) {
      if (commitmentOccursOn(commitment, date)) scheduled.push({ date, commitment });
    }
  }
  return scheduled.sort(compareScheduled);
}

/** "Vem aí": Provas e Entregas da Criança nos próximos 3 dias, sem contar hoje, do mais próximo ao mais distante. */
export function upcomingCommitments(
  commitments: readonly Commitment[],
  childId: string,
  today: CalendarDate,
): ScheduledCommitment[] {
  return commitmentsForChild(commitments, childId, addDays(today, 1), addDays(today, UPCOMING_DAYS)).filter(
    (entry) => UPCOMING_TYPES.includes(entry.commitment.type),
  );
}

/**
 * O Compromisso já passou (aparência de passado, sem aviso de atraso): dia anterior a hoje, ou hoje
 * depois do horário (o fim, se houver; senão o início). Sem horário, só fica passado no dia seguinte:
 * a spec fala em "depois do período", mas o fim de cada período ainda não está definido.
 */
export function isCommitmentPast(entry: ScheduledCommitment, today: CalendarDate, nowTime: string): boolean {
  if (entry.date !== today) return entry.date < today;
  const { time } = entry.commitment;
  return time !== null && (time.end ?? time.start) <= nowTime;
}
