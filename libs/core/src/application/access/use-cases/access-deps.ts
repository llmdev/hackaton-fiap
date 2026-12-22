import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChildCredentialRepository } from '../ports/child-credential-repository.ts';
import type { DeviceRepository } from '../ports/device-repository.ts';
import type { DeviceTokenGenerator } from '../ports/device-token-generator.ts';
import type { PatternHasher } from '../ports/pattern-hasher.ts';
import type { PatternLockAlerts } from '../ports/pattern-lock-alerts.ts';

/** Portas do acesso da Criança no mobile (ADR-0017, ADR-0028). */
export interface AccessDeps {
  readonly devices: DeviceRepository;
  readonly credentials: ChildCredentialRepository;
  readonly children: ChildRepository;
  readonly hasher: PatternHasher;
  readonly deviceTokens: DeviceTokenGenerator;
  readonly patternLockAlerts: PatternLockAlerts;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}
