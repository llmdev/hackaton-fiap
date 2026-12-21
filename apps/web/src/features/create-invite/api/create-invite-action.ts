'use server';

import type { InviteDto } from '@rotininha/contracts';
import { getServer } from '@/server/app-server';
import { toInviteDto } from '@/server/http/invite';
import { requireGuardian } from '@/server/session';
import { errorCode } from '@/shared';

export type CreateInviteState =
  | { readonly status: 'idle' }
  | { readonly status: 'success'; readonly invite: InviteDto }
  | { readonly status: 'error'; readonly message: string };

/** Gera um Convite da Família da sessão: código e link para copiar e compartilhar (sem e-mail, spec 002). */
export async function createInviteAction(_previous: CreateInviteState): Promise<CreateInviteState> {
  const { membership } = await requireGuardian();
  const server = getServer();
  try {
    return { status: 'success', invite: toInviteDto(await server.family.createInvite(membership.actor), server.baseURL) };
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message };
  }
}
