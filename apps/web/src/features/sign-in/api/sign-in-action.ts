'use server';

import { signInSchema } from '@rotininha/contracts';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { ROUTES } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type SignInField = 'email' | 'password';

/** Entra com e-mail e senha; o cookie de sessão é gravado pelo Better Auth (nextCookies). */
export async function signInAction(_previous: FormState<SignInField>, formData: FormData): Promise<FormState<SignInField>> {
  const fields = readFields(formData, ['email', 'password'] as const);
  const values = { email: fields.email };
  const parsed = signInSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values };
  }
  try {
    await getServer().accounts.signIn(parsed.data, await headers());
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', fieldErrors: { password: known.message }, values };
  }
  redirect(ROUTES.home);
}
