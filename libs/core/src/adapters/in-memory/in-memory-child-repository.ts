import type { ChildRepository } from '../../application/family/ports/child-repository.ts';
import type { ChildDirectory } from '../../application/task/ports/child-directory.ts';
import type { Child } from '../../domain/family/entities/child.ts';

/** Crianças em memória; também responde como ChildDirectory, como o adaptador do banco. */
export class InMemoryChildRepository implements ChildRepository, ChildDirectory {
  private readonly children = new Map<string, Child>();

  async save(child: Child): Promise<void> {
    this.children.set(child.id, child);
  }

  async findById(familyId: string, childId: string): Promise<Child | null> {
    const child = this.children.get(childId);
    return child && child.familyId === familyId ? child : null;
  }

  async listByFamily(familyId: string): Promise<Child[]> {
    return [...this.children.values()]
      .filter((child) => child.familyId === familyId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async delete(familyId: string, childId: string): Promise<void> {
    if ((await this.findById(familyId, childId)) !== null) this.children.delete(childId);
  }

  async listChildIds(familyId: string): Promise<string[]> {
    return (await this.listByFamily(familyId)).map((child) => child.id);
  }
}
