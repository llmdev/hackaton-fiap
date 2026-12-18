import {
  createInvite,
  INVITE_CODE_ALPHABET,
  inviteExpiresAt,
  isInviteExpired,
  isValidInviteCode,
  normalizeInviteCode,
  useInvite,
} from './invite.ts';

const createdAt = new Date('2027-01-01T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const at = (ms: number) => new Date(createdAt.getTime() + ms);

function invite() {
  return createInvite({ code: 'ABC234', familyId: 'family-1', createdBy: 'ana', now: createdAt });
}

describe('Convite', () => {
  it('tem código de 6 caracteres do alfabeto sem símbolos ambíguos', () => {
    expect(isValidInviteCode('ABC234')).toBe(true);
    expect(isValidInviteCode('ABC23')).toBe(false);
    expect(isValidInviteCode('ABC2345')).toBe(false);
    expect(isValidInviteCode('ABCO10')).toBe(false);
    expect(INVITE_CODE_ALPHABET).not.toMatch(/[O0I1L]/);
    expect(() => createInvite({ code: 'abc', familyId: 'f', createdBy: 'ana', now: createdAt })).toThrow(
      expect.objectContaining({ code: 'invite.invalid-code' }),
    );
  });

  it('normaliza o código digitado', () => {
    expect(normalizeInviteCode('  abc234 ')).toBe('ABC234');
  });

  it('vale por 7 dias', () => {
    expect(inviteExpiresAt(invite())).toEqual(at(7 * DAY));
    expect(isInviteExpired(invite(), at(7 * DAY - 1))).toBe(false);
    expect(isInviteExpired(invite(), at(7 * DAY))).toBe(true);
  });

  it('marca quem usou e quando', () => {
    const used = useInvite(invite(), 'bruno', at(DAY));
    expect(used.usedAt).toEqual(at(DAY));
    expect(used.usedBy).toBe('bruno');
  });

  it('CA-002-02: recusa o segundo uso', () => {
    const used = useInvite(invite(), 'bruno', at(DAY));
    expect(() => useInvite(used, 'carla', at(2 * DAY))).toThrow(expect.objectContaining({ code: 'invite.already-used' }));
  });

  it('CA-002-03: recusa Convite criado há 8 dias por expiração', () => {
    expect(() => useInvite(invite(), 'bruno', at(8 * DAY))).toThrow(expect.objectContaining({ code: 'invite.expired' }));
  });

  it('ainda aceita no último milissegundo dos 7 dias', () => {
    expect(useInvite(invite(), 'bruno', at(7 * DAY - 1)).usedBy).toBe('bruno');
  });
});
