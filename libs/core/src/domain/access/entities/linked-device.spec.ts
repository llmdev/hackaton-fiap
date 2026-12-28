import { emptyChildCredential } from './child-credential.ts';
import { assertDeviceLinked, linkDevice, revokeDevice } from './linked-device.ts';

const now = new Date('2027-01-10T12:00:00.000Z');
const later = new Date('2027-01-11T12:00:00.000Z');

describe('Aparelho vinculado', () => {
  it('nasce vinculado à Família de quem vinculou', () => {
    const device = linkDevice({ id: 'd1', familyId: 'silva', linkedBy: 'ana', now });
    expect(device).toEqual({ id: 'd1', familyId: 'silva', linkedBy: 'ana', linkedAt: now, revokedAt: null });
    expect(() => assertDeviceLinked(device)).not.toThrow();
  });

  it('desvinculado ou inexistente, recusa com o mesmo erro', () => {
    const revoked = revokeDevice(linkDevice({ id: 'd1', familyId: 'silva', linkedBy: 'ana', now }), later);
    expect(revoked.revokedAt).toEqual(later);
    expect(revokeDevice(revoked, new Date('2027-02-01T00:00:00.000Z')).revokedAt).toEqual(later);
    expect(() => assertDeviceLinked(revoked)).toThrow(expect.objectContaining({ code: 'device.not-linked' }));
    expect(() => assertDeviceLinked(null)).toThrow(expect.objectContaining({ code: 'device.not-linked' }));
  });
});

describe('credencial da Criança', () => {
  it('começa sem padrão, sem pausa e sem "Entrar sem desenho"', () => {
    expect(emptyChildCredential('silva', 'lia')).toEqual({
      childId: 'lia',
      familyId: 'silva',
      patternHash: null,
      failedAttempts: 0,
      lockedUntil: null,
      signInWithoutPattern: false,
    });
  });
});
