import type { ChildAges } from '../../application/focus/ports/child-ages.ts';

/** Idades fixas por criança para os testes; quem não está na lista tem `fallback` anos. */
export class FixedChildAges implements ChildAges {
  constructor(
    private readonly ages: Record<string, number> = {},
    private readonly fallback = 8,
  ) {}

  async ageOf(childId: string): Promise<number> {
    return this.ages[childId] ?? this.fallback;
  }
}
