// Cenário comum aos testes dos casos de uso de Família (não exportado no index).
import { inMemoryFamilyPorts } from './in-memory-family-ports.ts';
import type { Actor } from '../../domain/access/entities/actor.ts';
import { createFamilyUseCase } from '../../application/family/use-cases/create-family.ts';
import { createInviteUseCase } from '../../application/family/use-cases/create-invite.ts';

export const ana = { userId: 'ana', name: 'Ana' };
export const bruno = { userId: 'bruno', name: 'Bruno' };
export const carla = { userId: 'carla', name: 'Carla' };

export const guardianActor = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });
export const childActor = (familyId: string): Actor => ({ role: 'crianca', id: 'kid', familyId });

/** Família da Ana, com um Convite criado por ela. */
export async function familyWithInvite() {
  const deps = inMemoryFamilyPorts();
  const family = await createFamilyUseCase(deps, { person: ana, name: 'Família Silva' });
  const anaActor = guardianActor('ana', family.id);
  const invite = await createInviteUseCase(deps, anaActor);
  return { deps, family, anaActor, invite };
}
