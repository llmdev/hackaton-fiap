import type { ChildDirectory } from '../../application/task/ports/child-directory.ts';

/** Crianças de cada Família, fixas no teste: `{ familyId: [childId, …] }`. */
export class InMemoryChildDirectory implements ChildDirectory {
  constructor(private readonly childrenByFamily: Record<string, string[]>) {}

  async listChildIds(familyId: string): Promise<string[]> {
    return this.childrenByFamily[familyId] ?? [];
  }
}
