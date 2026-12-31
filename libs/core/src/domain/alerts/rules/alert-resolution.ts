/**
 * Ação de um Responsável que resolve Alertas sozinha (spec 002: "um Alerta se resolve sozinho quando
 * qualquer Responsável faz a ação correspondente").
 */
export type AlertResolvingAction =
  /** Pedido de ajuda resolvido (spec 004). */
  | { readonly kind: 'help-resolved'; readonly helpRequestId: string }
  /** Ocorrência confirmada ou devolvida com "pedir revisão": saiu de Aguardando confirmação (CA-002-10). */
  | { readonly kind: 'occurrence-decided'; readonly occurrenceId: string }
  /** Pedido de troca aprovado ou recusado. */
  | { readonly kind: 'exchange-decided'; readonly exchangeRequestId: string }
  /** Login por padrão destravado, padrão redefinido ou "Entrar sem desenho" ligado para a Criança. */
  | { readonly kind: 'pattern-unlocked'; readonly childId: string }
  /** Um Responsável leu a Conversa da Criança. */
  | { readonly kind: 'conversation-read'; readonly childId: string };

/**
 * Chave do assunto (ver `alertSubjectKey`) que a ação resolve. O Alerta "tempo esgotado" não tem ação
 * correspondente: nada é bloqueado (spec 001), então só sai da central quando um Responsável o dispensa.
 */
export function subjectKeyResolvedBy(action: AlertResolvingAction): string {
  switch (action.kind) {
    case 'help-resolved':
      return `help-requested:${action.helpRequestId}`;
    case 'occurrence-decided':
      return `awaiting-confirmation:${action.occurrenceId}`;
    case 'exchange-decided':
      return `exchange-requested:${action.exchangeRequestId}`;
    case 'pattern-unlocked':
      return `pattern-locked:${action.childId}`;
    case 'conversation-read':
      return `new-message:${action.childId}`;
  }
}
