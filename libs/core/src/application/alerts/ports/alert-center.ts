import type { Alert, AlertSubject } from '../../../domain/alerts/entities/alert.ts';
import type { AlertResolvingAction } from '../../../domain/alerts/rules/alert-resolution.ts';

/** Um fato que pede Alerta: de qual Família e Criança, sobre o quê e quando aconteceu. */
export interface AlertEvent {
  readonly familyId: string;
  readonly childId: string;
  readonly subject: AlertSubject;
  readonly at: Date;
}

/** Um Responsável fez a ação que resolve um Alerta (CA-002-10). */
export interface AlertResolvingEvent {
  readonly familyId: string;
  readonly action: AlertResolvingAction;
  /** Id do Responsável que agiu. */
  readonly by: string;
  readonly at: Date;
}

/**
 * Entrada da central de Alertas para os outros contextos (acesso, Ocorrência, trocas, chat). Quem gera
 * um fato chama `raise`; quem faz a ação de um Responsável chama `resolve`. O adaptador chama os dois na
 * mesma transação da ação que os causou, para o Alerta nunca ficar fora de sincronia com o fato.
 */
export interface AlertCenter {
  /** Abre um Alerta ou, se já houver um aberto do mesmo assunto, atualiza esse. */
  raise(event: AlertEvent): Promise<Alert>;
  /** Resolve o Alerta aberto do assunto da ação; devolve `null` quando não havia nenhum aberto. */
  resolve(event: AlertResolvingEvent): Promise<Alert | null>;
}
