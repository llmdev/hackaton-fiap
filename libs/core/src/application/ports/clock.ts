/** Relógio: o instante atual vem de fora do core, para os testes serem determinísticos. */
export interface Clock {
  now(): Date;
}
