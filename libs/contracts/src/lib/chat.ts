import { CHILD_QUICK_MESSAGES, GUARDIAN_QUICK_MESSAGES, MESSAGE_TEXT_MAX_LENGTH, type MessageCursor } from '@rotininha/core';
import { z } from 'zod';

// Chat da família e "Preciso de ajuda" (spec 004). As regras (quem lê, um pedido aberto por vez, estados
// da Ocorrência) ficam no core; aqui só a forma dos dados que passam pela API.

/** Códigos de erro do chat no problem+json, além dos de acesso (`access.*`, `child.not-in-family`). */
export const CHAT_ERROR_CODES = [
  'message.text-invalid',
  'message.request-key-required',
  'message.quick-unknown',
  'message.quick-is-help',
  'help.occurrence-closed',
  'help.step-invalid',
  'help.not-found',
] as const;

export type ChatErrorCode = (typeof CHAT_ERROR_CODES)[number];

const TEXT_MESSAGE = `Escreva uma mensagem de 1 a ${MESSAGE_TEXT_MAX_LENGTH} caracteres.`;

/** Texto escrito: de 1 a 500 caracteres sem contar os espaços das pontas, que saem (CA-004-03). */
export const messageTextSchema = z
  .string({ error: TEXT_MESSAGE })
  .trim()
  .min(1, { error: TEXT_MESSAGE })
  .max(MESSAGE_TEXT_MAX_LENGTH, { error: TEXT_MESSAGE });

/** Chave gerada pelo cliente a cada envio e repetida ao tentar de novo (CA-004-04, CA-004-06). */
export const requestKeySchema = z.string().trim().min(1).max(100);

const childQuickIds = CHILD_QUICK_MESSAGES.map((quick) => quick.id);
const guardianQuickIds = GUARDIAN_QUICK_MESSAGES.map((quick) => quick.id);
export const quickMessageIdSchema = z.enum([...childQuickIds, ...guardianQuickIds] as [string, ...string[]], {
  error: 'Escolha uma das mensagens rápidas.',
});

/** POST da Conversa: um texto escrito ou uma Mensagem rápida da lista de quem escreve. */
export const sendMessageSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), requestKey: requestKeySchema, text: messageTextSchema }),
  z.object({ kind: z.literal('quick'), requestKey: requestKeySchema, quickId: quickMessageIdSchema }),
]);

export type SendMessageInput = z.infer<typeof sendMessageSchema>;

const CURSOR_SEPARATOR = '~';

/**
 * Cursor da paginação na URL (`?after=` e `?before=`): o instante ISO e o id da mensagem, separados por `~`.
 * O instante ISO nunca tem `~`, então o id pode ter qualquer caractere.
 */
export function encodeMessageCursor(cursor: MessageCursor): string {
  return `${cursor.at.toISOString()}${CURSOR_SEPARATOR}${cursor.id}`;
}

export const messageCursorSchema = z
  .string()
  .transform((value, context): MessageCursor => {
    const separator = value.indexOf(CURSOR_SEPARATOR);
    const iso = value.slice(0, separator);
    const id = value.slice(separator + 1);
    const at = new Date(iso);
    if (separator < 1 || id === '' || !z.iso.datetime().safeParse(iso).success || Number.isNaN(at.getTime())) {
      context.addIssue({ code: 'custom', message: 'Cursor de mensagem inválido.' });
      return z.NEVER;
    }
    return { at, id };
  });

/** GET da Conversa: sem cursor, as 50 mais recentes; `before` carrega as anteriores; `after` é o polling. */
export const listMessagesQuerySchema = z
  .object({ before: messageCursorSchema.optional(), after: messageCursorSchema.optional() })
  .refine((query) => !(query.before && query.after), { error: 'Use before ou after, não os dois.' });

export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;

const actorRoleSchema = z.enum(['responsavel', 'crianca']);
const helpStepRefSchema = z.object({ number: z.number().int().min(1), total: z.number().int().min(1) });

export const messageAuthorSchema = z.object({ role: actorRoleSchema, id: z.string(), name: z.string() });

export const systemEventSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('help-asked'),
    helpRequestId: z.string(),
    childName: z.string(),
    taskTitle: z.string().nullable(),
    step: helpStepRefSchema.nullable(),
  }),
  z.object({ kind: z.literal('help-resolved'), helpRequestId: z.string(), resolverName: z.string() }),
]);

/**
 * Uma mensagem como a API devolve. `author` e `quickId` são nulos na de sistema; `event` só existe nela,
 * e a tela monta o texto de cada leitor com ele (o `text` é o que os Responsáveis leem).
 */
export const messageSchema = z.object({
  id: z.string(),
  childId: z.string(),
  kind: z.enum(['text', 'quick', 'system']),
  author: messageAuthorSchema.nullable(),
  text: z.string(),
  quickId: z.string().nullable(),
  event: systemEventSchema.nullable(),
  at: z.iso.datetime(),
});

export type MessageDto = z.infer<typeof messageSchema>;

export const helpRequestSchema = z.object({
  id: z.string(),
  childId: z.string(),
  status: z.enum(['open', 'resolved']),
  occurrenceId: z.string().nullable(),
  taskId: z.string().nullable(),
  taskTitle: z.string().nullable(),
  step: helpStepRefSchema.extend({ description: z.string() }).nullable(),
  askedAt: z.iso.datetime(),
  resolvedAt: z.iso.datetime().nullable(),
  resolvedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export type HelpRequestDto = z.infer<typeof helpRequestSchema>;

/** Uma página da Conversa, com os pedidos abertos para o cartão do Responsável. */
export const messagePageSchema = z.object({
  messages: z.array(messageSchema).max(50),
  hasMore: z.boolean(),
  openHelpRequests: z.array(helpRequestSchema),
});

export type MessagePageDto = z.infer<typeof messagePageSchema>;

/** POST de leitura: até qual mensagem o leitor viu (padrão: a mais recente). */
export const markReadSchema = z.object({ upTo: messageCursorSchema.optional() });

export type MarkReadInput = z.infer<typeof markReadSchema>;

/** POST do "Preciso de ajuda": pelo botão da Tarefa (com a etapa na tela, se houver) ou pela Conversa. */
export const askHelpSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('task'), taskId: z.string().min(1), step: z.number().int().min(1).nullable().default(null) }),
  z.object({ source: z.literal('chat') }),
]);

export type AskHelpInput = z.input<typeof askHelpSchema>;

export const askHelpResponseSchema = z.object({
  helpRequest: helpRequestSchema,
  /** Falso quando já havia um pedido aberto: nada novo foi criado. */
  created: z.boolean(),
  /** Para a resposta acolhedora: "Avisamos Mãe e Pai". */
  guardianNames: z.array(z.string()),
});

export type AskHelpResponse = z.infer<typeof askHelpResponseSchema>;

/** Não lidas por Conversa: uma por Criança da Família (Responsável) ou só a própria (Criança). */
export const unreadCountsResponseSchema = z.object({
  conversations: z.array(z.object({ childId: z.string(), unread: z.number().int().min(0) })),
});

export type UnreadCountsResponse = z.infer<typeof unreadCountsResponseSchema>;
