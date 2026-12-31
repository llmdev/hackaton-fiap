// Transação compartilhada entre repositórios (ADR-0035). O core não conhece transação: a chave de
// idempotência (`IdempotencyStore.once`) e as escritas da ação precisam cair na mesma transação do banco,
// mas cada uma passa por um adaptador diferente. O contexto fica num AsyncLocalStorage: quem abre a
// transação guarda o `tx` nele e todo repositório pega a conexão certa com `currentDb(this.db)`.
//
// Este é o único arquivo do web que chama `.transaction(` (regra do ESLint em apps/web/eslint.config.mjs).
// Abrir uma transação dentro de outra pegaria uma segunda conexão do pool e travaria esperando o lock
// da primeira. Aqui, quem já está numa transação só entra nela.
//
// Ordem dos locks, para não haver deadlock: chave de idempotência → criança (`lockChild`) → demais linhas.
// Só funciona em código do servidor Node que segue a cadeia de `await` (Route Handlers, Server Actions e
// casos de uso); não use em callbacks que o Better Auth chama por conta própria.
import { AsyncLocalStorage } from 'node:async_hooks';
import { DomainError } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import type { Database } from './client.ts';
import { children } from './schema.ts';

interface TransactionContext {
  /** O banco que abriu a transação: um contexto não vale para outra conexão. */
  readonly root: Database;
  readonly tx: Database;
  /** Crianças já travadas nesta transação e a Família de cada uma (no máximo uma). */
  readonly lockedChildren: Map<string, string>;
  /** Uma chave de idempotência está em andamento nesta transação (ver `inIdempotencyKeyTransaction`). */
  insideKey: boolean;
}

/** Travar uma criança no começo da transação: serializa saldo e estado dela (ver `lockChild`). */
export interface TransactionScope {
  readonly childId: string;
  /** Se vier, a criança precisa ser desta Família; senão, `child.not-in-family`. */
  readonly familyId?: string;
}

const storage = new AsyncLocalStorage<TransactionContext>();

function contextOf(db: Database): TransactionContext | undefined {
  const context = storage.getStore();
  return context && context.root === db ? context : undefined;
}

/** A conexão que um repositório deve usar: a transação em andamento, se houver, ou o próprio banco. */
export function currentDb(db: Database): Database {
  return contextOf(db)?.tx ?? db;
}

/**
 * Roda `fn` numa transação. Se já há uma transação deste banco no contexto, entra nela (sem savepoint:
 * um erro desfaz a transação inteira); senão, abre uma e a guarda no contexto até `fn` terminar.
 * Com `scope`, trava a criança antes de rodar `fn`.
 */
export async function inTransaction<T>(db: Database, fn: (tx: Database) => Promise<T>, scope?: TransactionScope): Promise<T> {
  const context = contextOf(db);
  if (context) {
    if (scope) await lockChild(db, scope.childId, scope.familyId);
    return fn(context.tx);
  }
  return db.transaction((tx) =>
    storage.run({ root: db, tx, lockedChildren: new Map(), insideKey: false }, async () => {
      if (scope) await lockChild(db, scope.childId, scope.familyId);
      return fn(tx);
    }),
  );
}

/**
 * A transação de uma chave de idempotência (`IdempotencyStore.once`). Recusa, com erro de programação, os
 * dois jeitos de inverter a ordem dos locks (chave → criança) e causar deadlock com um `once` simultâneo:
 * - abrir a chave depois de travar uma criança (`once` dentro de `transactional` com escopo);
 * - abrir uma chave dentro de outra (`once` dentro de `once`; a segunda chave viria depois da criança).
 * Dentro de uma transação sem criança travada (`transactional` sem escopo), o `once` entra nela.
 */
export async function inIdempotencyKeyTransaction<T>(db: Database, key: string, fn: (tx: Database) => Promise<T>): Promise<T> {
  const outer = contextOf(db);
  if (outer?.insideKey) {
    throw new Error(`A chave de idempotência ${key} foi aberta dentro de outra (once dentro de once). Ordem dos locks: chave → criança (ADR-0035).`);
  }
  if (outer && outer.lockedChildren.size > 0) {
    throw new Error(
      `A chave de idempotência ${key} foi aberta depois de travar uma criança (once dentro de transactional com escopo). Ordem dos locks: chave → criança (ADR-0035).`,
    );
  }
  return inTransaction(db, async (tx) => {
    const context = requireContext(db);
    context.insideKey = true;
    try {
      return await fn(tx);
    } finally {
      context.insideKey = false;
    }
  });
}

/**
 * `SELECT … FOR NO KEY UPDATE` na linha da criança: até a transação terminar, outra transação que trave a
 * mesma criança espera. É o que impede duas trocas (ou um ajuste e uma troca) de passarem do saldo disponível.
 * Travar de novo na mesma transação não vai ao banco. Só roda dentro de `inTransaction`. Uma transação
 * trava no máximo uma criança: duas, em ordens diferentes em duas transações, dariam deadlock.
 *
 * Não é `FOR UPDATE` de propósito: gravar uma linha com chave estrangeira para a criança (a chave de
 * idempotência, por exemplo) já põe um `FOR KEY SHARE` nela. Duas transações nesse ponto pediriam
 * `FOR UPDATE` uma contra o `KEY SHARE` da outra e entrariam em deadlock. `NO KEY UPDATE` convive com
 * `KEY SHARE` e continua exclusivo entre quem trava a criança.
 */
export async function lockChild(db: Database, childId: string, familyId?: string): Promise<void> {
  const context = requireContext(db);
  let lockedFamily = context.lockedChildren.get(childId);
  if (lockedFamily === undefined) {
    if (context.lockedChildren.size > 0) {
      throw new Error(`A transação já travou outra criança; não trave ${childId} também (ADR-0035).`);
    }
    const [row] = await context.tx.select({ familyId: children.familyId }).from(children).where(eq(children.id, childId)).for('no key update');
    if (!row) throw notInFamily();
    lockedFamily = row.familyId;
    context.lockedChildren.set(childId, lockedFamily);
  }
  if (familyId !== undefined && lockedFamily !== familyId) throw notInFamily();
}

function requireContext(db: Database): TransactionContext {
  const context = contextOf(db);
  if (!context) throw new Error('lockChild só roda dentro de inTransaction.');
  return context;
}

const notInFamily = () => new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
