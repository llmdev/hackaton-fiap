// Schema Drizzle do Rotininha (ADR-0016). As migrações em ./migrations são geradas dele com
// `pnpm db:generate` e versionadas; nunca edite uma migração já aplicada.
// Isolamento por família: toda tabela de dados de uma Família tem family_id, e todo repositório filtra por ele.
import type {
  AchievementBadge,
  ActorRole,
  CalendarDate,
  ChildAvatarTone,
  ColorMode,
  ConfirmationMode,
  Contrast,
  DailyMasteryPoints,
  ExchangeRequestStatus,
  FamilyHistoryAction,
  FontSizeLevel,
  OccurrenceEventKind,
  OccurrenceStatus,
  Palette,
  Period,
  Schedule,
  SeedEntry,
  Skill,
  TaskRevision,
  TaskTiming,
} from '@rotininha/core';
import {
  bigint,
  boolean,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const instant = (name: string) =>
  timestamp(name, { withTimezone: true, mode: 'date' });

// --- Autenticação (Better Auth, ADR-0017) ---
// Tabelas do modelo do Better Auth 1.7 (user, session, account, verification), com nomes no plural e
// colunas em snake_case. As chaves dos objetos são os nomes de campo que o adaptador Drizzle espera:
// não renomeie sem conferir a documentação da versão instalada.

/**
 * Usuários autenticados. Responsáveis entram com e-mail e senha. A Criança (ADR-0030) tem id igual ao
 * da linha em children, e-mail sintético `<id>@crianca.rotininha.invalid` e nenhuma linha em accounts.
 */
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
  (table) => [
    index('children_family_id_idx').on(table.familyId),
    // Alvo das chaves estrangeiras (child_id, family_id) das tabelas de progresso e loja (ADR-0035):
    // o banco garante que a Criança é da Família da linha.
    unique('children_id_family_id_unique').on(table.id, table.familyId),
  ],
);

/**
 * Preferências de acessibilidade de cada Criança (ADR-0022, ADR-0033). Uma linha por Criança, criada no
 * primeiro salvamento; sem linha, valem as do padrão. "Entrar sem desenho" fica em child_credentials.
 */
export const childPreferences = pgTable(
  'child_preferences',
  {
    childId: text('child_id')
      .primaryKey()
      .references(() => children.id, { onDelete: 'cascade' }),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    fontSize: integer('font_size').$type<FontSizeLevel>().notNull().default(1),
    contrast: text('contrast').$type<Contrast>().notNull().default('standard'),
    colorMode: text('color_mode').$type<ColorMode>().notNull().default('light'),
    palette: text('palette').$type<Palette>().notNull().default('sol'),
    dyslexiaFont: boolean('dyslexia_font').notNull().default(false),
    simpleMode: boolean('simple_mode').notNull().default(false),
    reducedMotion: boolean('reduced_motion').notNull().default(false),
    sound: boolean('sound').notNull().default(true),
    updatedAt: instant('updated_at').notNull(),
  },
  (table) => [index('child_preferences_family_id_idx').on(table.familyId)],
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
    position: bigint('position', {
      mode: 'number',
    }).generatedAlwaysAsIdentity(),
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
  (table) => [
    index('family_history_family_id_position_idx').on(
      table.familyId,
      table.position,
    ),
  ],
);

// --- Tarefas (ADR-0029) ---
// Uniões do core (recorrência, tempo, forma de confirmação) e listas (revisões, histórico) ficam em jsonb,
// no formato dos tipos do core. As portas de Tarefa não recebem a Família, mas toda tabela tem family_id:
// os repositórios gravam e conferem por ele, e a Criança é apagada em cascata (CA-002-09).

/** Uma linha do histórico da Ocorrência, com o instante em texto ISO (o repositório converte para Date). */
export interface StoredOccurrenceEvent {
  readonly kind: OccurrenceEventKind;
  readonly at: string;
  readonly by: { readonly role: ActorRole; readonly id: string } | null;
  readonly comment?: string;
}

/** Tarefas: a definição vive nas revisões, para que editar mude só o futuro (CA-001-02). */
export const tasks = pgTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    endsFrom: text('ends_from').$type<CalendarDate>(),
    revisions: jsonb('revisions').$type<TaskRevision[]>().notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('tasks_child_id_idx').on(table.childId),
    index('tasks_family_id_idx').on(table.familyId),
  ],
);

/** Ocorrências com estado. O id é `taskId@data`, o que impede duas Ocorrências da mesma Tarefa no dia. */
export const occurrences = pgTable(
  'occurrences',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    date: text('date').$type<CalendarDate>().notNull(),
    skill: text('skill').$type<Skill>().notNull(),
    seeds: integer('seeds').notNull(),
    confirmation: jsonb('confirmation').$type<ConfirmationMode>().notNull(),
    schedule: jsonb('schedule').$type<Schedule | null>(),
    timing: jsonb('timing').$type<TaskTiming>().notNull(),
    status: text('status').$type<OccurrenceStatus>().notNull(),
    attempt: integer('attempt').notNull(),
    reviewComment: text('review_comment'),
    seedsCredited: boolean('seeds_credited').notNull(),
    history: jsonb('history').$type<StoredOccurrenceEvent[]>().notNull(),
  },
  (table) => [
    index('occurrences_child_id_date_idx').on(table.childId, table.date),
    // Fila "Aguardando confirmação" da Família (ADR-0035).
    index('occurrences_family_status_idx').on(table.familyId, table.status),
  ],
);

/** Escolhas: 2 ou 3 Tarefas oferecidas num dia e período; a criança escolhe uma (CA-001-19). */
export const choices = pgTable(
  'choices',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    date: text('date').$type<CalendarDate>().notNull(),
    period: text('period').$type<Period>().notNull(),
    taskIds: jsonb('task_ids').$type<string[]>().notNull(),
    chosenTaskId: text('chosen_task_id'),
  },
  (table) => [index('choices_child_id_date_idx').on(table.childId, table.date)],
);

// --- Acesso da criança (ADR-0017, ADR-0030) ---

/**
 * Aparelhos vinculados à Família. Só o hash SHA-256 do token fica aqui: o token em si existe apenas
 * no aparelho. Desvincular marca revoked_at, e o token deixa de valer.
 */
export const linkedDevices = pgTable(
  'linked_devices',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    linkedBy: text('linked_by').notNull(),
    linkedAt: instant('linked_at').notNull(),
    revokedAt: instant('revoked_at'),
  },
  (table) => [index('linked_devices_family_id_idx').on(table.familyId)],
);

/**
 * Como cada Criança entra no aparelho: hash do Padrão de desenho (scrypt com salt), erros seguidos,
 * pausa e "Entrar sem desenho". Uma linha por Criança, apagada junto com ela (CA-002-09).
 */
export const childCredentials = pgTable(
  'child_credentials',
  {
    childId: text('child_id')
      .primaryKey()
      .references(() => children.id, { onDelete: 'cascade' }),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    patternHash: text('pattern_hash'),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lockedUntil: instant('locked_until'),
    signInWithoutPattern: boolean('sign_in_without_pattern').notNull().default(false),
  },
  (table) => [index('child_credentials_family_id_idx').on(table.familyId)],
);

// --- Livro de Sementes (ADR-0032) ---

/**
 * O que cada tipo de linha do Livro de Sementes guarda além das colunas comuns, no formato do core.
 * Instantes vão em texto ISO (o repositório converte para Date).
 */
export type StoredSeedDetails =
  | { readonly kind: 'occurrence'; readonly occurrenceId: string; readonly skill: Skill }
  | { readonly kind: 'adjustment'; readonly direction: 'credit' | 'debit'; readonly reason: string; readonly by: string }
  | { readonly kind: 'gift'; readonly reason: string | null; readonly by: string; readonly seenAt: string | null }
  | { readonly kind: 'exchange'; readonly exchangeRequestId: string; readonly rewardName: string; readonly by: string };

/**
 * Livro de Sementes: créditos de Ocorrência, Ajustes, Brindes e débitos de troca. O saldo é a soma do livro,
 * calculada no core. O livro só cresce; o crédito de uma Ocorrência tem id próprio e entra uma vez só.
 */
export const seedEntries = pgTable(
  'seed_entries',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<SeedEntry['kind']>().notNull(),
    seeds: integer('seeds').notNull(),
    at: instant('at').notNull(),
    details: jsonb('details').$type<StoredSeedDetails>().notNull(),
  },
  (table) => [index('seed_entries_child_id_idx').on(table.childId)],
);

// --- Progresso, loja e idempotência (ADR-0035) ---
// Tabelas das portas do core que ainda viviam só em memória. Todas têm family_id e são apagadas em
// cascata com a Família e com a Criança (CA-002-09). A chave estrangeira (child_id, family_id) garante
// no banco que a Criança da linha é da Família da linha.

/**
 * Chaves de idempotência já usadas (`IdempotencyStore.once`). A chave entra na mesma transação das
 * escritas da ação: se a ação falha, a chave some com ela e uma nova tentativa roda. Sem TTL no MVP.
 */
export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    key: text('key').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id').references(() => children.id, { onDelete: 'cascade' }),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [index('idempotency_keys_family_id_idx').on(table.familyId), foreignKey({ name: 'idempotency_keys_child_family_fk', columns: [table.childId, table.familyId], foreignColumns: [children.id, children.familyId] }).onDelete('cascade')],
);

/** Pontos de domínio por criança, Habilidade e dia (spec 001, Habilidades). */
export const skillDays = pgTable(
  'skill_days',
  {
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    skill: text('skill').$type<Skill>().notNull(),
    date: text('date').$type<CalendarDate>().notNull(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    points: integer('points').$type<DailyMasteryPoints>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.childId, table.skill, table.date] }), foreignKey({ name: 'skill_days_child_family_fk', columns: [table.childId, table.familyId], foreignColumns: [children.id, children.familyId] }).onDelete('cascade')],
);

/** Conquistas: uma por criança e chave (`achievementKey`). Nunca se apagam, só com a criança. */
export const achievements = pgTable(
  'achievements',
  {
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    badge: jsonb('badge').$type<AchievementBadge>().notNull(),
    earnedAt: instant('earned_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.childId, table.key] }), foreignKey({ name: 'achievements_child_family_fk', columns: [table.childId, table.familyId], foreignColumns: [children.id, children.familyId] }).onDelete('cascade')],
);

/** Recompensas da loja da Família. Arquivar tira da loja sem apagar os Pedidos que a citam. */
export const rewards = pgTable(
  'rewards',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    seeds: integer('seeds').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    archivedAt: instant('archived_at'),
  },
  (table) => [index('rewards_family_id_idx').on(table.familyId)],
);

/**
 * Pedidos de troca. reward_id não tem chave estrangeira: o Pedido copia nome e custo e continua valendo
 * se a Recompensa for arquivada. A chave do cliente é única por criança (RF23).
 */
export const exchangeRequests = pgTable(
  'exchange_requests',
  {
    id: text('id').primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    requestKey: text('request_key').notNull(),
    rewardId: text('reward_id').notNull(),
    rewardName: text('reward_name').notNull(),
    seeds: integer('seeds').notNull(),
    status: text('status').$type<ExchangeRequestStatus>().notNull(),
    requestedAt: instant('requested_at').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: instant('decided_at'),
  },
  (table) => [
    uniqueIndex('exchange_requests_child_request_key_idx').on(table.childId, table.requestKey),
    index('exchange_requests_family_status_idx').on(table.familyId, table.status),
    foreignKey({ name: 'exchange_requests_child_family_fk', columns: [table.childId, table.familyId], foreignColumns: [children.id, children.familyId] }).onDelete('cascade'),
  ],
);

export const schema = {
  users,
  sessions,
  accounts,
  verifications,
  families,
  guardians,
  children,
  childPreferences,
  invites,
  familyHistory,
  tasks,
  occurrences,
  choices,
  linkedDevices,
  childCredentials,
  seedEntries,
  idempotencyKeys,
  skillDays,
  achievements,
  rewards,
  exchangeRequests,
};

/** Tabelas no formato que o adaptador Drizzle do Better Auth recebe. */
export const authSchema = {
  user: users,
  session: sessions,
  account: accounts,
  verification: verifications,
};
