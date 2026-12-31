import type { Alert } from '../../../domain/alerts/entities/alert.ts';

export type AlertStatusFilter = 'open' | 'all';

/**
 * Alertas da Família. Tudo é filtrado pela Família (ADR-0016): um id de outra Família é inexistente.
 * O adaptador garante no banco o que o domínio pede: no máximo um Alerta aberto por `subjectKey` na
 * Família (índice único parcial), para dois fatos simultâneos não abrirem dois Alertas.
 */
export interface AlertRepository {
  save(alert: Alert): Promise<void>;
  findById(familyId: string, id: string): Promise<Alert | null>;
  /** O Alerta aberto do assunto, se houver. */
  findOpenBySubject(familyId: string, subjectKey: string): Promise<Alert | null>;
  listByFamily(familyId: string, status: AlertStatusFilter): Promise<Alert[]>;
  countOpen(familyId: string): Promise<number>;
  /** Exclusão definitiva de uma Criança (CA-002-09): nenhum Alerta dela fica para trás. */
  deleteByChild(familyId: string, childId: string): Promise<void>;
}
