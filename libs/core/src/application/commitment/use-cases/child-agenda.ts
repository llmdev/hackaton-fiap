import type { Actor } from '../../../domain/access/entities/actor.ts';
import {
  commitmentsForChild,
  type ScheduledCommitment,
  upcomingCommitments,
} from '../../../domain/commitment/rules/commitment-agenda.ts';
import { addDays, type CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import { assertCanViewChild } from '../../progress/use-cases/child-access.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import { getToday } from '../../task/use-cases/get-today.ts';
import type { CommitmentRepository } from '../ports/commitment-repository.ts';

// Leitura da agenda de uma Criança: o "Meu dia" (a própria Criança) e o painel semanal (Responsável da
// Família). Compromisso é só informativo: nada aqui mexe em Ocorrência, Sementes ou progresso.

/** Maior intervalo de uma consulta: cobre o mês do painel com folga e evita expandir séries sem fim. */
export const MAX_AGENDA_DAYS = 62;

export interface ChildAgendaDeps {
  readonly commitments: CommitmentRepository;
  readonly children: ChildDirectory;
  readonly clock: Clock;
}

export interface ChildAgendaQuery {
  readonly childId: string;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

/**
 * Compromissos da Criança em cada dia do intervalo (inclusive), na ordem da linha do tempo: os da Família
 * toda e os em que ela foi escolhida (CA-003-09, CA-003-19). A Criança só consulta a própria agenda.
 */
export async function listChildCommitmentsUseCase(
  deps: ChildAgendaDeps,
  actor: Actor,
  { childId, from, to }: ChildAgendaQuery,
): Promise<ScheduledCommitment[]> {
  if (to < from || addDays(from, MAX_AGENDA_DAYS - 1) < to) {
    throw new DomainError('commitment.range-invalid', `Consulte de 1 a ${MAX_AGENDA_DAYS} dias por vez.`);
  }
  await assertCanViewChild(deps.children, actor, childId);
  const commitments = await deps.commitments.listByFamily(actor.familyId);
  return commitmentsForChild(
    commitments.filter((commitment) => commitment.familyId === actor.familyId),
    childId,
    from,
    to,
  );
}

/** "Vem aí" da Criança: Provas e Entregas dos próximos 3 dias, sem contar hoje (CA-003-14). */
export async function listUpcomingCommitmentsUseCase(
  deps: ChildAgendaDeps,
  actor: Actor,
  childId: string,
): Promise<ScheduledCommitment[]> {
  await assertCanViewChild(deps.children, actor, childId);
  const commitments = await deps.commitments.listByFamily(actor.familyId);
  return upcomingCommitments(
    commitments.filter((commitment) => commitment.familyId === actor.familyId),
    childId,
    getToday(deps.clock),
  );
}
