import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import type { Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';

/**
 * Ocorrências com estado. Uma Ocorrência só é gravada quando algo acontece com ela (a criança começa,
 * conclui, ou o dia se encerra); antes disso ela é só prevista pela recorrência da Tarefa (Pendente).
 */
export interface OccurrenceRepository {
  /** Grava a Ocorrência recém-aberta só se ainda não existe uma com o mesmo id (abrir duas vezes não sobrescreve). */
  create(occurrence: Occurrence): Promise<void>;
  save(occurrence: Occurrence): Promise<void>;
  findById(id: string): Promise<Occurrence | null>;
  listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Occurrence[]>;
  /** Ocorrências da Família Aguardando confirmação, de qualquer dia e de todas as Crianças (fila do Responsável). */
  listAwaitingConfirmation(familyId: string): Promise<Occurrence[]>;
}
