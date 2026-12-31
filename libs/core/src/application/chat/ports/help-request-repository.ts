import type { HelpRequest } from '../../../domain/chat/entities/help-request.ts';
import type { HelpRequests } from '../../progress/ports/help-requests.ts';

/**
 * Pedidos de ajuda. Implementa também a porta `HelpRequests` do progresso: `askedForHelp` responde se
 * houve pedido na Ocorrência, **contando os já resolvidos**, porque o bônus de autonomia do dia se perde
 * mesmo depois que o pedido é resolvido (CA-001-11, CA-004-11). Toda leitura e escrita filtra pela Família.
 *
 * Um aberto por vez (decisão de implementação da #25, a registrar no ADR-0038): no máximo um pedido aberto
 * por Ocorrência e, sem Ocorrência, no máximo um aberto por Criança. No banco, índices únicos parciais
 * (`WHERE status = 'open'`) garantem a regra mesmo com pedidos simultâneos.
 */
export interface HelpRequestRepository extends HelpRequests {
  /**
   * Grava o pedido aberto só se não houver outro aberto no mesmo lugar (a mesma Ocorrência ou, sem
   * Ocorrência, a mesma Criança). Devolve `false`, sem gravar, quando já havia.
   */
  open(request: HelpRequest): Promise<boolean>;
  /** Grava o pedido resolvido só se ele ainda estava aberto. Devolve `false` quando outro já resolveu. */
  resolve(request: HelpRequest): Promise<boolean>;
  findById(familyId: string, id: string): Promise<HelpRequest | null>;
  /** O pedido aberto da Ocorrência ou, com `occurrenceId` nulo, o aberto sem Ocorrência da Criança. */
  findOpen(familyId: string, childId: string, occurrenceId: string | null): Promise<HelpRequest | null>;
  /** Os pedidos abertos da Criança, do mais antigo para o mais recente (o cartão do Responsável). */
  listOpenByChild(familyId: string, childId: string): Promise<HelpRequest[]>;
}
