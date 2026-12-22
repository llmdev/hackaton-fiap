import { z } from 'zod';

/** Tons do avatar da Criança (os mesmos do core e do design system). */
export const childAvatarToneSchema = z.enum(['manha', 'tarde', 'noite'], { error: 'Escolha uma das cores do avatar.' });

/**
 * Formulário de cadastro e edição de Criança (spec 002): só apelido, ano de nascimento e avatar ou foto.
 * A foto vai à parte, como arquivo, e o core confere tipo, tamanho e metadados (ADR-0018). Os limites
 * de ano dependem do dia e ficam no core.
 */
export const childFormSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, { error: 'Escreva como a criança gosta de ser chamada.' })
    .max(30, { error: 'Use até 30 caracteres no apelido.' }),
  birthYear: z.coerce.number({ error: 'Escolha o ano de nascimento.' }).int({ error: 'Escolha o ano de nascimento.' }),
  avatarTone: childAvatarToneSchema,
});

export type ChildFormInput = z.infer<typeof childFormSchema>;

/** Criança como a API a devolve: sem a chave interna da foto, só se ela tem uma. */
export const childSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  birthYear: z.number().int(),
  avatarTone: childAvatarToneSchema,
  hasPhoto: z.boolean(),
});

export type ChildDto = z.infer<typeof childSchema>;

/** Confirmação explícita da exclusão: o Responsável digita o apelido. */
export const deleteChildSchema = z.object({
  confirmation: z.string().trim().min(1, { error: 'Digite o apelido para confirmar.' }),
});
