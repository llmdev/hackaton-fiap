// Cenário comum aos testes dos casos de uso do chat (não exportado no index).
import type { Actor } from '../../domain/access/entities/actor.ts';
import type { Child } from '../../domain/family/entities/child.ts';
import type { Family } from '../../domain/family/entities/family.ts';
import type { TaskInput } from '../../domain/task/entities/task.ts';
import { InMemoryChildRepository } from './in-memory-child-repository.ts';
import { InMemoryConversationReadRepository } from './in-memory-conversation-read-repository.ts';
import { InMemoryConversationRepository } from './in-memory-conversation-repository.ts';
import { InMemoryFamilyRepository } from './in-memory-family-repository.ts';
import { InMemoryHelpRequestRepository } from './in-memory-help-request-repository.ts';
import { anaDay } from './occurrence-scenario.ts';
import { RecordingChatNotices } from './recording-chat-notices.ts';

export { ana, dad, mom } from './occurrence-scenario.ts';
export const bia: Actor = { role: 'crianca', id: 'bia', familyId: 'f1' };
export const zeca: Actor = { role: 'responsavel', id: 'zeca', familyId: 'f2' };

const joinedAt = new Date('2026-12-01T12:00:00-03:00');

function family(id: string, guardians: readonly [string, string][]): Family {
  return {
    id,
    name: `Família ${id}`,
    photoKey: null,
    createdAt: joinedAt,
    guardians: guardians.map(([guardianId, name]) => ({ id: guardianId, name, joinedAt })),
  };
}

function child(id: string, familyId: string, nickname: string, order: number): Child {
  return { id, familyId, nickname, birthYear: 2017, avatarTone: 'manha', photoKey: null, createdAt: new Date(joinedAt.getTime() + order) };
}

/**
 * O dia da `ana` (ver `anaDay`) mais as portas do chat em memória. A família `f1` tem os Responsáveis
 * Mãe (`mom`) e Pai (`dad`) e as crianças Ana e Bia; a `f2` tem o Zeca e o Caio. Os pedidos de ajuda
 * respondem também como a porta `HelpRequests` do progresso.
 */
export async function chatDay(inputs: readonly TaskInput[] = [], now?: Date) {
  const day = await anaDay(inputs, now);
  const families = new InMemoryFamilyRepository();
  await families.save(family('f1', [['mom', 'Mãe'], ['dad', 'Pai']]));
  await families.save(family('f2', [['zeca', 'Zeca']]));
  const children = new InMemoryChildRepository();
  await children.save(child('ana', 'f1', 'Ana', 1));
  await children.save(child('bia', 'f1', 'Bia', 2));
  await children.save(child('caio', 'f2', 'Caio', 3));
  return {
    ...day,
    families,
    children,
    helpRequests: new InMemoryHelpRequestRepository(),
    conversations: new InMemoryConversationRepository(),
    reads: new InMemoryConversationReadRepository(),
    notices: new RecordingChatNotices(),
  };
}
