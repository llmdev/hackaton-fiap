import { toInviteDto } from './invite.ts';

describe('toInviteDto', () => {
  it('monta o link público e a validade de 7 dias', () => {
    const invite = { code: 'ABC234', familyId: 'f1', createdBy: 'ana', createdAt: new Date('2027-01-01T12:00:00.000Z'), usedAt: null, usedBy: null };
    expect(toInviteDto(invite, 'http://localhost:3000')).toEqual({
      code: 'ABC234',
      url: 'http://localhost:3000/convite/ABC234',
      expiresAt: '2027-01-08T12:00:00.000Z',
    });
  });
});
