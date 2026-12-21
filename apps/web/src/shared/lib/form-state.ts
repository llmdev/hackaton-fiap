// Estado dos formulários com Server Action (useActionState). Mensagens já vêm na voz do design system.

export interface FormState<Field extends string = string> {
  readonly status: 'idle' | 'error' | 'success';
  /** Mensagem geral, acima do botão (ex.: "E-mail ou senha não conferem"). */
  readonly message?: string;
  /** Erro de cada campo, ao lado dele. */
  readonly fieldErrors?: Partial<Record<Field, string>>;
  /** O que a pessoa digitou, para o formulário não esvaziar depois de um erro (nunca a senha). */
  readonly values?: Partial<Record<Field, string>>;
}

export const idleState: FormState = { status: 'idle' };

/** Lê os campos de texto do FormData; o que não é texto vira string vazia. */
export function readFields<Field extends string>(formData: FormData, fields: readonly Field[]): Record<Field, string> {
  const entries = fields.map((field) => {
    const value = formData.get(field);
    return [field, typeof value === 'string' ? value : ''] as const;
  });
  return Object.fromEntries(entries) as Record<Field, string>;
}

interface IssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** Primeiro erro de cada campo, a partir dos issues de um schema (Zod). */
export function fieldErrorsFromIssues<Field extends string>(issues: readonly IssueLike[]): Partial<Record<Field, string>> {
  const errors: Partial<Record<string, string>> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? '');
    errors[field] ??= issue.message;
  }
  return errors as Partial<Record<Field, string>>;
}

/** Código e mensagem de um erro conhecido (DomainError do core ou AccountError da conta). */
export function errorCode(error: unknown): { code: string; message: string } | null {
  if (error instanceof Error && 'code' in error && typeof error.code === 'string') {
    return { code: error.code, message: error.message };
  }
  return null;
}
