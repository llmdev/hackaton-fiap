import { DomainError } from '../../shared/domain-error.ts';
import type { Actor } from '../entities/actor.ts';

/** Recursos que só um Responsável cadastra, edita e exclui (spec 002, RN04; Compromisso, spec 003). */
export type ManagedResource = 'child' | 'task' | 'reward' | 'commitment';

/**
 * Garante que o Actor é Responsável da Família informada.
 * Recusa a Criança (`access.child-not-allowed`) e quem é de outra Família (`access.other-family`).
 */
export function assertGuardianOfFamily(actor: Actor, familyId: string): void {
  assertSameFamily(actor, familyId);
  if (actor.role !== 'responsavel') {
    throw new DomainError('access.child-not-allowed', 'Só um Responsável pode fazer esta ação.');
  }
}

/** Garante que o Actor pertence à Família informada, qualquer que seja o papel. */
export function assertSameFamily(actor: Actor, familyId: string): void {
  if (actor.familyId !== familyId) {
    throw new DomainError('access.other-family', 'Esta ação é de outra família.');
  }
}

/**
 * Cadastrar, editar ou excluir Criança, Tarefa ou Recompensa: só Responsável da própria Família.
 * O recurso entra no nome para deixar explícito, em cada caso de uso, o que está sendo protegido.
 */
export function assertCanManage(actor: Actor, _resource: ManagedResource, familyId: string): void {
  assertGuardianOfFamily(actor, familyId);
}

/** Ações que só a própria Criança faz no "Meu dia" (começar, pausar, concluir uma Ocorrência). */
export function assertChild(actor: Actor): void {
  if (actor.role !== 'crianca') {
    throw new DomainError('access.child-only', 'Só a criança pode fazer esta ação no próprio dia.');
  }
}
