import { DomainError } from '../../shared/domain-error.ts';

/**
 * Aparelho vinculado (ADR-0017, GLOSSARY): celular ou tablet que um Responsável ligou à Família.
 * Sem esse vínculo, nenhuma Criança entra. O token do aparelho só existe no próprio aparelho; o servidor
 * guarda apenas o hash dele (ADR-0030).
 */
export interface LinkedDevice {
  readonly id: string;
  readonly familyId: string;
  /** Responsável que vinculou. */
  readonly linkedBy: string;
  readonly linkedAt: Date;
  /** Quando foi desvinculado; nulo enquanto vale. */
  readonly revokedAt: Date | null;
}

export function linkDevice(input: { id: string; familyId: string; linkedBy: string; now: Date }): LinkedDevice {
  return { id: input.id, familyId: input.familyId, linkedBy: input.linkedBy, linkedAt: input.now, revokedAt: null };
}

export function revokeDevice(device: LinkedDevice, now: Date): LinkedDevice {
  return device.revokedAt ? device : { ...device, revokedAt: now };
}

/** Garante que o aparelho existe e continua vinculado. Não diz qual dos dois falhou. */
export function assertDeviceLinked(device: LinkedDevice | null): asserts device is LinkedDevice {
  if (!device || device.revokedAt) {
    throw new DomainError('device.not-linked', 'Este aparelho não está vinculado a uma família. Peça a um responsável para vincular.');
  }
}
