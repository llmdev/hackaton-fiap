import { PROBLEM_CONTENT_TYPE, problemSchema, type Problem } from '@rotininha/contracts';

/** Resposta de erro `application/problem+json` (ADR-0021). */
export function problemResponse(problem: Omit<Problem, 'type'> & { type?: string }): Response {
  const body = problemSchema.parse({ type: 'about:blank', ...problem });
  return new Response(JSON.stringify(body), { status: body.status, headers: { 'content-type': PROBLEM_CONTENT_TYPE } });
}

export const unauthenticated = (): Response =>
  problemResponse({ status: 401, title: 'Não autenticado', detail: 'Entre com o seu e-mail e a sua senha.', code: 'auth.unauthenticated' });
