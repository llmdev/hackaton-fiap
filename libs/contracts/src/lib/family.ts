import { z } from 'zod';

export const createFamilySchema = z.object({
  name: z.string().trim().min(1, { error: 'Dê um nome para a família.' }).max(60, { error: 'Use até 60 caracteres no nome.' }),
});

export type CreateFamilyInput = z.infer<typeof createFamilySchema>;

/** Convite recém-criado: o Responsável copia o código ou o link e compartilha (sem envio de e-mail, spec 002). */
export const inviteSchema = z.object({
  code: z.string().length(6),
  url: z.url(),
  expiresAt: z.iso.datetime(),
});

export type InviteDto = z.infer<typeof inviteSchema>;

/**
 * GET /api/me — quem é a pessoa da sessão. Responsável: `family` é nulo enquanto ela não cria nem entra
 * numa Família. Criança (ADR-0030): sem e-mail, sempre com Família.
 */
export const meResponseSchema = z.union([
  z.object({
    user: z.object({ id: z.string(), name: z.string(), email: z.email() }),
    family: z.object({ id: z.string(), name: z.string(), role: z.literal('responsavel') }).nullable(),
  }),
  z.object({
    user: z.object({ id: z.string(), name: z.string(), email: z.null() }),
    family: z.object({ id: z.string(), name: z.string(), role: z.literal('crianca') }),
  }),
]);

export type MeResponse = z.infer<typeof meResponseSchema>;

/**
 * Formulário de edição da Família: o nome, com os mesmos limites da criação. A foto vai à parte, como
 * arquivo, e o core confere tipo, tamanho e metadados (ADR-0018); `removePhoto` tira a foto atual.
 */
export const updateFamilySchema = createFamilySchema.extend({
  removePhoto: z.preprocess((value) => value === 'on' || value === true, z.boolean()).default(false),
});

export type UpdateFamilyInput = z.infer<typeof updateFamilySchema>;

/** Remover outro Responsável: o id de quem sai, que o core confere na Família de quem pede. */
export const removeGuardianSchema = z.object({
  guardianId: z.string().trim().min(1, { error: 'Escolha quem vai sair da família.' }),
});

export type RemoveGuardianInput = z.infer<typeof removeGuardianSchema>;
