import { DomainError } from '../../shared/domain-error.ts';
import type { Actor } from '../entities/actor.ts';
import { assertCanManage, assertChild, assertGuardianOfFamily, assertSameFamily, type ManagedResource } from './permissions.ts';

const child: Actor = { role: 'crianca', id: 'child-1', familyId: 'family-a' };
const guardian: Actor = { role: 'responsavel', id: 'guardian-1', familyId: 'family-a' };

function codeOf(action: () => void): string | undefined {
  try {
    action();
  } catch (error) {
    if (error instanceof DomainError) return error.code;
    throw error;
  }
  return undefined;
}

describe('permissões por papel', () => {
  const resources: ManagedResource[] = ['child', 'task', 'reward', 'commitment'];
  const operations = ['cadastrar', 'editar', 'excluir'] as const;
  const cases = resources.flatMap((resource) => operations.map((operation) => [operation, resource] as const));

  it.each(cases)('CA-002-07: sessão de Criança não pode %s %s', (_operation, resource) => {
    expect(codeOf(() => assertCanManage(child, resource, 'family-a'))).toBe('access.child-not-allowed');
  });

  it.each(resources)('Responsável da própria Família gerencia %s', (resource) => {
    expect(codeOf(() => assertCanManage(guardian, resource, 'family-a'))).toBeUndefined();
  });

  it('recusa Responsável de outra Família', () => {
    expect(codeOf(() => assertGuardianOfFamily(guardian, 'family-b'))).toBe('access.other-family');
    expect(codeOf(() => assertCanManage(guardian, 'task', 'family-b'))).toBe('access.other-family');
  });

  it('assertSameFamily aceita qualquer papel da própria Família e recusa outra', () => {
    expect(codeOf(() => assertSameFamily(child, 'family-a'))).toBeUndefined();
    expect(codeOf(() => assertSameFamily(child, 'family-b'))).toBe('access.other-family');
  });

  it('assertChild aceita a Criança e recusa o Responsável', () => {
    expect(codeOf(() => assertChild(child))).toBeUndefined();
    expect(codeOf(() => assertChild(guardian))).toBe('access.child-only');
  });
});
