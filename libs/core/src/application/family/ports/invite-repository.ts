import type { Invite } from '../../../domain/family/entities/invite.ts';

export interface InviteRepository {
  findByCode(code: string): Promise<Invite | null>;
  /** O código é único; o adaptador garante isso (índice único no banco). */
  save(invite: Invite): Promise<void>;
}
