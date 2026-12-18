/** Data e hora atuais. Implementada fora do core; nos testes, um relógio fixo. */
export interface Clock {
  now(): Date;
}
