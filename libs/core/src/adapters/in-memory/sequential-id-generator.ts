import type { IdGenerator } from '../../application/ports/id-generator.ts';

/** Ids previsíveis (`id-1`, `id-2`, …) para os testes. */
export class SequentialIdGenerator implements IdGenerator {
  private counter = 0;

  next(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}
