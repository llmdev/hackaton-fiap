import { z } from 'zod';
import { childAvatarToneSchema } from './child.ts';

// Acesso da Criança no mobile (ADR-0017, ADR-0030): Aparelho vinculado, Padrão de desenho e
// "Entrar sem desenho". As regras (tamanho do padrão, pausa por erros) ficam no core.

/** Cabeçalho com o token do Aparelho vinculado. O token nunca vai na URL. */
export const DEVICE_TOKEN_HEADER = 'x-rotininha-device';

/** Pontos da grade 3×3, numerados de 0 a 8 linha por linha, na ordem desenhada. */
export const drawnPatternSchema = z
  .array(z.number().int().min(0).max(8), { error: 'Desenhe ligando os pontos da grade.' })
  .min(4, { error: 'Ligue pelo menos 4 pontos.' })
  .max(9, { error: 'A grade tem só 9 pontos.' })
  .refine((points) => new Set(points).size === points.length, { error: 'Cada ponto entra uma vez só no desenho.' });

/** POST /api/aparelhos: o token só aparece nesta resposta; o aparelho guarda, o servidor fica com o hash. */
export const linkDeviceResponseSchema = z.object({
  token: z.string().min(1),
  deviceId: z.string(),
  familyId: z.string(),
  linkedAt: z.iso.datetime(),
});

export type LinkDeviceResponse = z.infer<typeof linkDeviceResponseSchema>;

export const deviceChildSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  avatarTone: childAvatarToneSchema,
  hasPhoto: z.boolean(),
  hasPattern: z.boolean(),
  /** Até quando o login por padrão está pausado; nulo quando não está. */
  lockedUntil: z.iso.datetime().nullable(),
  signInWithoutPattern: z.boolean(),
});

export type DeviceChildDto = z.infer<typeof deviceChildSchema>;

/** GET /api/aparelho/criancas: as Crianças da Família do aparelho vinculado. */
export const deviceChildrenResponseSchema = z.object({ children: z.array(deviceChildSchema) });

export type DeviceChildrenResponse = z.infer<typeof deviceChildrenResponseSchema>;

/**
 * POST /api/auth/sign-in/pattern. O padrão não é validado aqui: um desenho malformado conta como erro,
 * como um desenho errado, para não ensinar a regra a quem tenta adivinhar.
 */
export const patternSignInSchema = z.object({
  childId: z.string().min(1),
  pattern: z.array(z.number().int()).max(9),
});

export type PatternSignInInput = z.infer<typeof patternSignInSchema>;

/** POST /api/auth/sign-in/child: "Entrar sem desenho", feito pelo Responsável logado no aparelho. */
export const childSignInSchema = z.object({ childId: z.string().min(1) });

export type ChildSignInInput = z.infer<typeof childSignInSchema>;

/** PUT /api/criancas/:id/padrao */
export const setPatternSchema = z.object({ pattern: drawnPatternSchema });

export type SetPatternInput = z.infer<typeof setPatternSchema>;

/** PUT /api/criancas/:id/entrar-sem-desenho */
export const setSignInWithoutPatternSchema = z.object({ enabled: z.boolean() });

export type SetSignInWithoutPatternInput = z.infer<typeof setSignInWithoutPatternSchema>;

/** Resposta de erro do login por padrão quando o login está pausado. */
export const patternLockedSchema = z.object({ code: z.literal('pattern.locked'), lockedUntil: z.iso.datetime() });
