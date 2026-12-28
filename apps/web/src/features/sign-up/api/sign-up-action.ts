'use server';

import { signUpSchema } from '@rotininha/contracts';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { ROUTES } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type SignUpField = 'name' | 'email' | 'password' | 'inviteCode';

/** Cria a conta e, com código, já entra na Família de quem convidou; sem código, segue para criar a Família. */
export async function signUpAction(_previous: FormState<SignUpField>, formData: FormData): Promise<FormState<SignUpField>> {
  const fields = readFields(formData, ['name', 'email', 'password', 'inviteCode'] as const);
  const values = { name: fields.name, email: fields.email, inviteCode: fields.inviteCode };
  const parsed = signUpSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values };
  }
  let joinedFamily: boolean;
  try {
    ({ joinedFamily } = await getServer().accounts.signUp(parsed.data, await headers()));
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    if (known.code.startsWith('invite.')) return { status: 'error', fieldErrors: { inviteCode: known.message }, values };
    if (known.code === 'auth.email-taken' || known.code === 'auth.email-reserved') return { status: 'error', fieldErrors: { email: known.message }, values };
    return { status: 'error', message: known.message, values };
  }
  redirect(joinedFamily ? ROUTES.home : ROUTES.createFamily);
}
