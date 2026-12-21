import { z } from 'zod';

// Formulários de conta do Responsável no web (ADR-0017). Mensagens na voz do design system:
// dizem o que fazer, sem culpar a pessoa.

/** Limites de senha, iguais aos configurados no Better Auth. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Digite um e-mail válido, como nome@exemplo.com.' }));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, { error: `A senha precisa de pelo menos ${PASSWORD_MIN_LENGTH} caracteres.` })
  .max(PASSWORD_MAX_LENGTH, { error: `A senha pode ter até ${PASSWORD_MAX_LENGTH} caracteres.` });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Digite a sua senha.' }),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, { error: 'Digite o seu nome.' }).max(80, { error: 'Use até 80 caracteres no nome.' }),
  email,
  password: newPassword,
  /** Código do Convite; vazio quando a pessoa vai criar uma Família nova. */
  inviteCode: z
    .string()
    .trim()
    .transform((code) => (code === '' ? undefined : code.toUpperCase()))
    .optional(),
});

export const requestPasswordResetSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(1, { error: 'O link de troca de senha está incompleto. Peça um novo.' }),
  password: newPassword,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type RequestPasswordResetInput = z.infer<typeof requestPasswordResetSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
