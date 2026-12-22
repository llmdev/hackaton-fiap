// Schema Drizzle do Rotininha (ADR-0016). As migrações em ./migrations são geradas dele com
// `pnpm db:generate` e versionadas; nunca edite uma migração já aplicada.
// Isolamento por família: toda tabela de dados de uma Família tem family_id, e todo repositório filtra por ele.
import type { ActorRole, ChildAvatarTone, FamilyHistoryAction } from '@rotininha/core';
import { bigint, boolean, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

// --- Autenticação (Better Auth, ADR-0017) ---
// Tabelas do modelo do Better Auth 1.7 (user, session, account, verification), com nomes no plural e
// colunas em snake_case. As chaves dos objetos são os nomes de campo que o adaptador Drizzle espera:
// não renomeie sem conferir a documentação da versão instalada.

/** Usuários autenticados. Hoje só Responsáveis; a Criança (papel `crianca`, sem e-mail) chega com a #15/#17. */
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: instant('created_at').notNull().defaultNow(),
  updatedAt: instant('updated_at').notNull().defaultNow(),
});

/** Sessões: o cookie httpOnly do web guarda o token. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: instant('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);

/** Credenciais. Para e-mail e senha, providerId é `credential` e `password` guarda só o hash. */
export const accounts = pgTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: instant('access_token_expires_at'),
    refreshTokenExpiresAt: instant('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (table) => [index('accounts_user_id_idx').on(table.userId)],
);

/** Tokens de uso único do Better Auth, como o de troca de senha. */
export const verifications = pgTable(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (table) => [index('verifications_identifier_idx').on(table.identifier)],
);

// --- Família ---

export const families = pgTable('families', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** Chave da foto no armazenamento privado (ADR-0018); a coluna guarda o nome antigo para evitar migração. */
  photoKey: text('photo_url'),
  createdAt: instant('created_at').notNull(),
});

/**
 * Responsáveis. O id é o do usuário autenticado (Better Auth, ADR-0017). No MVP a pessoa é Responsável
 * de uma só Família, por isso user_id é a chave primária.
 */
export const guardians = pgTable(
  'guardians',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    joinedAt: instant('joined_at').notNull(),
  },
  (table) => [index('guardians_family_id_idx').on(table.familyId)],
);

/**
 * Crianças, com o cadastro mínimo da spec 002 (apelido, ano de nascimento, avatar ou foto). A coluna do
 * apelido se chama `name` desde a migração inicial.
 * Exclusão definitiva (CA-002-09): toda tabela com dados de uma Criança referencia children.id com
 * `onDelete: 'cascade'`, para que apagar a linha daqui apague tudo o que é dela. A foto sai pelo FileStorage.
 */
export const children = pgTable(
  'children',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    nickname: text('name').notNull(),
    birthYear: integer('birth_year').notNull(),
    avatarTone: text('avatar_tone').$type<ChildAvatarTone>().notNull(),
    /** Chave no armazenamento privado (ADR-0018); nunca uma URL pública. */
    photoKey: text('photo_key'),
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

export const schema = { users, sessions, accounts, verifications, families, guardians, children, invites, familyHistory };

/** Tabelas no formato que o adaptador Drizzle do Better Auth recebe. */
export const authSchema = { user: users, session: sessions, account: accounts, verification: verifications };
