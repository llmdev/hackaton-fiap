import { signInSchema } from '@rotininha/contracts';

export interface SignInFieldErrors {
  email?: string;
  password?: string;
}

/** Confere e-mail e senha antes de mandar, com as mensagens do contrato (as mesmas do web). */
export function validateSignIn(input: { email: string; password: string }): { ok: true; email: string; password: string } | { ok: false; errors: SignInFieldErrors } {
  const parsed = signInSchema.safeParse(input);
  if (parsed.success) return { ok: true, ...parsed.data };
  const errors: SignInFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if ((field === 'email' || field === 'password') && !errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}
