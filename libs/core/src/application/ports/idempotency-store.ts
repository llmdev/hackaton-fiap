/**
 * Garante que uma ação com efeito (creditar, confirmar, reservar) rode uma única vez por chave,
 * mesmo com chamadas repetidas ou simultâneas (RN06, RF23, ADR-0016).
 *
 * O adaptador precisa ser atômico: por exemplo, gravar a chave numa tabela com índice único na mesma
 * transação das escritas da ação. Se a ação falhar, a chave não fica gravada e uma nova tentativa roda.
 */
export interface IdempotencyStore {
  /**
   * Roda `action` se a chave ainda não foi usada e devolve `true`. Se a chave já foi usada (ou está
   * em uso por uma chamada simultânea), espera essa chamada terminar, não roda nada e devolve `false`.
   */
  once(key: string, action: () => Promise<void>): Promise<boolean>;
}
