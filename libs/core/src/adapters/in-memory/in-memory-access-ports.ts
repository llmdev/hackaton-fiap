import type { ChildCredentialRepository } from '../../application/access/ports/child-credential-repository.ts';
import type { DeviceRepository } from '../../application/access/ports/device-repository.ts';
import type { DeviceTokenGenerator } from '../../application/access/ports/device-token-generator.ts';
import type { PatternHasher } from '../../application/access/ports/pattern-hasher.ts';
import type { PatternLockAlert, PatternLockAlerts } from '../../application/access/ports/pattern-lock-alerts.ts';
import type { ChildCredential } from '../../domain/access/entities/child-credential.ts';
import { serializeDrawnPattern, type DrawnPattern } from '../../domain/access/entities/drawn-pattern.ts';
import type { LinkedDevice } from '../../domain/access/entities/linked-device.ts';
import { isPatternLocked } from '../../domain/access/entities/pattern-lock.ts';

/** Aparelhos em memória, indexados pelo "hash" do token, como o adaptador do banco. */
export class InMemoryDeviceRepository implements DeviceRepository {
  private readonly byId = new Map<string, { device: LinkedDevice; tokenHash: string }>();

  async save(device: LinkedDevice, token?: string): Promise<void> {
    const current = this.byId.get(device.id);
    const tokenHash = token ? fakeHash(token) : current?.tokenHash;
    if (!tokenHash) throw new Error(`Aparelho ${device.id} sem token.`);
    this.byId.set(device.id, { device, tokenHash });
  }

  async findByToken(token: string): Promise<LinkedDevice | null> {
    const hash = fakeHash(token);
    return [...this.byId.values()].find((entry) => entry.tokenHash === hash)?.device ?? null;
  }

  /** O que ficou guardado, para o teste conferir que o token não está lá. */
  storedTokenHashes(): string[] {
    return [...this.byId.values()].map((entry) => entry.tokenHash);
  }
}

/** Credenciais em memória; `childFamilies` responde por findFamilyOfChild, como a tabela de Crianças. */
export class InMemoryChildCredentialRepository implements ChildCredentialRepository {
  private readonly credentials = new Map<string, ChildCredential>();

  constructor(private readonly childFamilies: (childId: string) => Promise<string | null> = async () => null) {}

  async find(familyId: string, childId: string): Promise<ChildCredential | null> {
    return this.current(familyId, childId);
  }

  async listByFamily(familyId: string): Promise<ChildCredential[]> {
    return [...this.credentials.values()].filter((credential) => credential.familyId === familyId);
  }

  async save(credential: ChildCredential): Promise<void> {
    const current = this.credentials.get(credential.childId);
    if (current && current.familyId !== credential.familyId) throw new Error('Credencial de outra família.');
    this.credentials.set(credential.childId, credential);
  }

  // Ler e gravar sem `await` no meio deixa cada método atômico, como o UPDATE condicional do Postgres.
  async reserveAttempt(familyId: string, childId: string, now: Date): Promise<number | null> {
    const credential = this.current(familyId, childId);
    if (!credential || isPatternLocked(credential, now)) return null;
    const failedAttempts = credential.failedAttempts + 1;
    this.credentials.set(childId, { ...credential, failedAttempts });
    return failedAttempts;
  }

  async clearAttempts(familyId: string, childId: string, attempt: number, now: Date): Promise<void> {
    const credential = this.current(familyId, childId);
    if (!credential || credential.failedAttempts !== attempt || isPatternLocked(credential, now)) return;
    this.credentials.set(childId, { ...credential, failedAttempts: 0, lockedUntil: null });
  }

  async pauseIfUnpaused(familyId: string, childId: string, lockedUntil: Date, now: Date): Promise<{ lockedUntil: Date; paused: boolean }> {
    const credential = this.current(familyId, childId);
    if (!credential) throw new Error(`Credencial de ${childId} não encontrada.`);
    if (credential.lockedUntil && isPatternLocked(credential, now)) return { lockedUntil: credential.lockedUntil, paused: false };
    this.credentials.set(childId, { ...credential, failedAttempts: 0, lockedUntil });
    return { lockedUntil, paused: true };
  }

  private current(familyId: string, childId: string): ChildCredential | null {
    const credential = this.credentials.get(childId);
    return credential && credential.familyId === familyId ? credential : null;
  }

  async findFamilyOfChild(childId: string): Promise<string | null> {
    return this.credentials.get(childId)?.familyId ?? (await this.childFamilies(childId));
  }
}

/** "Hash" reversível e previsível para os testes: deixa claro que o padrão não é guardado como veio. */
export const fakePatternHasher: PatternHasher = {
  hash: async (pattern: DrawnPattern) => `hash:${[...serializeDrawnPattern(pattern)].reverse().join('')}`,
  verify: async (pattern: DrawnPattern, hash: string) => hash === `hash:${[...serializeDrawnPattern(pattern)].reverse().join('')}`,
};

/** Tokens previsíveis (`token-1`, `token-2`…). */
export class SequentialDeviceTokens implements DeviceTokenGenerator {
  private counter = 0;

  generate(): string {
    this.counter += 1;
    return `token-${this.counter}`;
  }
}

/** Guarda os alertas de login pausado, para os testes conferirem. */
export class RecordingPatternLockAlerts implements PatternLockAlerts {
  readonly sent: PatternLockAlert[] = [];

  async send(alert: PatternLockAlert): Promise<void> {
    this.sent.push(alert);
  }
}

function fakeHash(token: string): string {
  return `sha:${token}`;
}
