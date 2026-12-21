// Schema Drizzle do Rotininha (ADR-0016). As migrações em ./migrations são geradas dele com
// `pnpm db:generate` e versionadas; nunca edite uma migração já aplicada.
// Isolamento por família: toda tabela de dados de uma Família tem family_id, e todo repositório filtra por ele.
import type { ActorRole, FamilyHistoryAction } from '@rotininha/core';
import { bigint, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const families = pgTable('families', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  photoUrl: text('photo_url'),
  createdAt: instant('created_at').notNull(),
});

/**
 * Responsáveis. O id é o do usuário autenticado (Better Auth, ADR-0017); a chave estrangeira para a
 * tabela de usuários entra com a autenticação (#14). No MVP a pessoa é Responsável de uma só Família,
 * por isso user_id é a chave primária.
 */
export const guardians = pgTable(
  'guardians',
  {
    userId: text('user_id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    joinedAt: instant('joined_at').notNull(),
  },
  (table) => [index('guardians_family_id_idx').on(table.familyId)],
);

/** Crianças. Por enquanto só o que a Tarefa precisa (ChildDirectory); o cadastro completo vem na #15. */
export const children = pgTable(
  'children',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [index('children_family_id_idx').on(table.familyId)],
);

/** Convites: o código é a chave primária, o que garante a unicidade exigida pela porta InviteRepository. */
export const invites = pgTable(
  'invites',
  {
    code: text('code').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull(),
    createdAt: instant('created_at').notNull(),
    usedAt: instant('used_at'),
    usedBy: text('used_by'),
  },
  (table) => [index('invites_family_id_idx').on(table.familyId)],
);

/**
 * Histórico da Família. Nomes gravados no momento da ação (spec 002); sem chave estrangeira para
 * Responsáveis, porque o histórico continua depois que a pessoa sai. `position` guarda a ordem de gravação,
 * que desempata ações no mesmo instante.
 */
export const familyHistory = pgTable(
  'family_history',
  {
    id: text('id').primaryKey(),
    position: bigint('position', { mode: 'number' }).generatedAlwaysAsIdentity(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    occurredAt: instant('occurred_at').notNull(),
    action: text('action').$type<FamilyHistoryAction>().notNull(),
    actorId: text('actor_id').notNull(),
    actorRole: text('actor_role').$type<ActorRole>().notNull(),
    actorName: text('actor_name').notNull(),
    subjectId: text('subject_id'),
    subjectName: text('subject_name'),
  },
  (table) => [index('family_history_family_id_position_idx').on(table.familyId, table.position)],
);

export const schema = { families, guardians, children, invites, familyHistory };
