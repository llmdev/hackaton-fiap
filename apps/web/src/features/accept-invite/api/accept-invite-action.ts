'use server';

import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requirePersonWithoutFamily, ROUTES } from '@/server/session';
import { errorCode, readFields, type FormState } from '@/shared';

export type AcceptInviteField = 'inviteCode';

/** Quem já tem conta mas ainda não tem Família entra numa pelo código do Convite. */
export async function acceptInviteAction(
  _previous: FormState<AcceptInviteField>,
  formData: FormData,
): Promise<FormState<AcceptInviteField>> {
  const person = await requirePersonWithoutFamily();
  const { inviteCode } = readFields(formData, ['inviteCode'] as const);
  const values = { inviteCode };
  if (inviteCode.trim() === '') {
    return { status: 'error', fieldErrors: { inviteCode: 'Digite o código de 6 caracteres que você recebeu.' }, values };
  }
  try {
    await getServer().family.acceptInvite({ person: { userId: person.user.id, name: person.user.name }, code: inviteCode });
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', fieldErrors: { inviteCode: known.message }, values };
  }
  redirect(ROUTES.home);
}
