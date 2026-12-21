'use server';

import { resetPasswordSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { ROUTES } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type ResetPasswordField = 'token' | 'password';

/** Grava a senha nova com o token do link; as sessões abertas são encerradas e a pessoa entra de novo. */
export async function resetPasswordAction(
  _previous: FormState<ResetPasswordField>,
  formData: FormData,
): Promise<FormState<ResetPasswordField>> {
  const parsed = resetPasswordSchema.safeParse(readFields(formData, ['token', 'password'] as const));
  if (!parsed.success) {
    const fieldErrors = fieldErrorsFromIssues<ResetPasswordField>(parsed.error.issues);
    return { status: 'error', message: fieldErrors.token, fieldErrors: { password: fieldErrors.password } };
  }
  try {
    await getServer().accounts.resetPassword(parsed.data);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message };
  }
  redirect(`${ROUTES.signIn}?senha=trocada`);
}
