import type { InviteRepository } from '../../application/family/ports/invite-repository.ts';
import type { Invite } from '../../domain/family/entities/invite.ts';

export class InMemoryInviteRepository implements InviteRepository {
  private readonly invites = new Map<string, Invite>();

  async findByCode(code: string): Promise<Invite | null> {
    return this.invites.get(code) ?? null;
  }

  async save(invite: Invite): Promise<void> {
    this.invites.set(invite.code, invite);
  }
}
