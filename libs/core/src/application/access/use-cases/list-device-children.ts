import type { ChildAvatarTone } from '../../../domain/family/entities/child.ts';
import { isPatternLocked } from '../../../domain/access/entities/pattern-lock.ts';
import type { AccessDeps } from './access-deps.ts';
import { findLinkedDevice } from './link-device.ts';

/** Criança como a tela "Quem vai entrar?" do aparelho a mostra: só apelido, avatar e como entra. */
export interface DeviceChild {
  readonly id: string;
  readonly nickname: string;
  readonly avatarTone: ChildAvatarTone;
  readonly hasPhoto: boolean;
  readonly hasPattern: boolean;
  /** Até quando o login por padrão está pausado; nulo quando não está. */
  readonly lockedUntil: Date | null;
  readonly signInWithoutPattern: boolean;
}

/** Crianças da Família do aparelho vinculado. Aparelho sem vínculo não vê ninguém (`device.not-linked`). */
export async function listDeviceChildrenUseCase(
  deps: Pick<AccessDeps, 'devices' | 'credentials' | 'children' | 'clock'>,
  deviceToken: string,
): Promise<DeviceChild[]> {
  const device = await findLinkedDevice(deps, deviceToken);
  const [children, credentials] = await Promise.all([
    deps.children.listByFamily(device.familyId),
    deps.credentials.listByFamily(device.familyId),
  ]);
  const now = deps.clock.now();
  return children.map((child) => {
    const credential = credentials.find((item) => item.childId === child.id);
    const locked = credential && isPatternLocked(credential, now) ? credential.lockedUntil : null;
    return {
      id: child.id,
      nickname: child.nickname,
      avatarTone: child.avatarTone,
      hasPhoto: child.photoKey !== null,
      hasPattern: Boolean(credential?.patternHash),
      lockedUntil: locked,
      signInWithoutPattern: credential?.signInWithoutPattern ?? false,
    };
  });
}
