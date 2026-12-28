import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH, type Clock, type DeviceTokenGenerator, type IdGenerator, type InviteCodeGenerator } from '@rotininha/core';

/** Relógio do sistema. */
export const systemClock: Clock = { now: () => new Date() };

/** Ids UUID v4. */
export const randomIds: IdGenerator = { next: () => randomUUID() };

/** Códigos de Convite sorteados com gerador criptográfico, sem viés entre os símbolos. */
export const randomInviteCodes: InviteCodeGenerator = {
  generate: () =>
    Array.from({ length: INVITE_CODE_LENGTH }, () => INVITE_CODE_ALPHABET.charAt(randomInt(INVITE_CODE_ALPHABET.length))).join(''),
};

/** Token do Aparelho vinculado: 256 bits do gerador criptográfico, em base64url. */
export const randomDeviceTokens: DeviceTokenGenerator = { generate: () => randomBytes(32).toString('base64url') };
