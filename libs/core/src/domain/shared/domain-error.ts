/**
 * Erro de regra de negócio: algo que o domínio não permite (não é falha técnica).
 * Cada regra violada tem um `code` estável, que as camadas de fora traduzem em mensagem
 * para a pessoa (ex.: resposta HTTP, texto na tela). O domínio não conhece HTTP nem texto de UI.
 */
export class DomainError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
