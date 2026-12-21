'use server';

import { requestPasswordResetSchema } from '@rotininha/contracts';
import { getServer } from '@/server/app-server';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type RequestPasswordResetField = 'email';

/** Pede o link de troca de senha. Responde igual exista a conta ou não, para não revelar quem tem cadastro. */
export async function requestPasswordResetAction(
  _previous: FormState<RequestPasswordResetField>,
  formData: FormData,
): Promise<FormState<RequestPasswordResetField>> {
  const fields = readFields(formData, ['email'] as const);
  const parsed = requestPasswordResetSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values: fields };
  }
  const server = getServer();
  try {
    await server.accounts.requestPasswordReset(parsed.data, `${server.baseURL}/trocar-senha`);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message, values: fields };
  }
  return { status: 'success', values: fields };
}
