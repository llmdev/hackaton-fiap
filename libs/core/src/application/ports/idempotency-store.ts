/**
 * Dono de uma chave de idempotência: a Família e, quando a ação mexe no saldo ou no estado de uma
 * criança, a própria criança. O adaptador do banco usa o dono para apagar as chaves junto com a Família
 * ou a criança e para serializar as ações de uma mesma criança (ADR-0035).
 */
export interface IdempotencyOwner {
  readonly familyId: string;
  readonly childId?: string;
}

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
   * O dono é obrigatório: toda chave pertence a uma Família. Com `owner.childId`, o adaptador serializa a ação com as outras escritas da mesma criança, para as
   * leituras de saldo dentro de `action` valerem até o fim dela.
   */
  once(key: string, action: () => Promise<void>, owner: IdempotencyOwner): Promise<boolean>;
}
