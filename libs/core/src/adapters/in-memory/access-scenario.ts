// Cenário comum aos testes do acesso da Criança (não exportado no index).
import type { AccessDeps } from '../../application/access/use-cases/access-deps.ts';
import type { Child } from '../../domain/family/entities/child.ts';
import { childActor, guardianActor } from './family-scenario.ts';
import { FixedClock } from './fixed-clock.ts';
import {
  InMemoryChildCredentialRepository,
  InMemoryDeviceRepository,
  RecordingPatternLockAlerts,
  SequentialDeviceTokens,
  fakePatternHasher,
} from './in-memory-access-ports.ts';
import { InMemoryChildRepository } from './in-memory-child-repository.ts';
import { SequentialIdGenerator } from './sequential-id-generator.ts';

const createdAt = new Date('2027-01-01T12:00:00.000Z');
const child = (id: string, familyId: string, nickname: string): Child => ({
  id,
  familyId,
  nickname,
  birthYear: 2018,
  avatarTone: 'tarde',
  photoKey: null,
  createdAt,
});

/** Família Silva (Ana, Lia e Theo) e Família Souza (Carla e Davi). */
export async function accessScenario() {
  const children = new InMemoryChildRepository();
  await children.save(child('lia', 'silva', 'Lia'));
  await children.save(child('theo', 'silva', 'Theo'));
  await children.save(child('davi', 'souza', 'Davi'));
  const clock = new FixedClock(new Date('2027-01-10T12:00:00.000Z'));
  const devices = new InMemoryDeviceRepository();
  const credentials = new InMemoryChildCredentialRepository(async (id) =>
    (await children.findById('silva', id))?.familyId ?? (await children.findById('souza', id))?.familyId ?? null,
  );
  const patternLockAlerts = new RecordingPatternLockAlerts();
  const deps: AccessDeps = {
    devices,
    credentials,
    children,
    hasher: fakePatternHasher,
    deviceTokens: new SequentialDeviceTokens(),
    patternLockAlerts,
    clock,
    ids: new SequentialIdGenerator(),
  };
  return {
    deps,
    clock,
    devices,
    credentials,
    patternLockAlerts,
    ana: guardianActor('ana', 'silva'),
    carla: guardianActor('carla', 'souza'),
    kid: childActor('silva'),
  };
}
