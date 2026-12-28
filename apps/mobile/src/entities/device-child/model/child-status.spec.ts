import type { DeviceChildDto } from '@rotininha/contracts';
import { describe, expect, it } from 'vitest';
import { childAccessStatus } from './child-status.ts';

const lia: DeviceChildDto = { id: 'lia', nickname: 'Lia', avatarTone: 'tarde', hasPhoto: false, hasPattern: true, lockedUntil: null, signInWithoutPattern: false };

describe('situação de acesso da Criança', () => {
  it('descreve desenho, pausa e "Entrar sem desenho"', () => {
    expect(childAccessStatus(lia)).toBe('Desenho cadastrado');
    expect(childAccessStatus({ ...lia, hasPattern: false })).toBe('Ainda sem desenho');
    expect(childAccessStatus({ ...lia, hasPattern: false, signInWithoutPattern: true })).toBe('Entra sem desenho');
    expect(childAccessStatus({ ...lia, lockedUntil: '2027-01-10T15:05:00.000Z' })).toBe('Login pausado até 12:05');
  });
});
