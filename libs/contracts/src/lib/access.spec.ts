import {
  DEVICE_TOKEN_HEADER,
  deviceChildrenResponseSchema,
  linkDeviceResponseSchema,
  patternSignInSchema,
  setPatternSchema,
  setSignInWithoutPatternSchema,
} from './access.ts';

describe('schemas do acesso da Criança', () => {
  it('o token do aparelho vai num cabeçalho próprio', () => {
    expect(DEVICE_TOKEN_HEADER).toBe('x-rotininha-device');
  });

  it('cadastro do padrão: 4 a 9 pontos da grade, sem repetir', () => {
    expect(setPatternSchema.safeParse({ pattern: [0, 1, 2, 5] }).success).toBe(true);
    expect(setPatternSchema.safeParse({ pattern: [0, 1, 2] }).success).toBe(false);
    expect(setPatternSchema.safeParse({ pattern: [0, 1, 2, 9] }).success).toBe(false);
    expect(setPatternSchema.safeParse({ pattern: [0, 1, 1, 2] }).success).toBe(false);
  });

  it('login por padrão aceita desenho malformado: quem decide é o core, contando como erro', () => {
    expect(patternSignInSchema.safeParse({ childId: 'lia', pattern: [0, 0] }).success).toBe(true);
    expect(patternSignInSchema.safeParse({ childId: '', pattern: [0, 1, 2, 3] }).success).toBe(false);
    expect(patternSignInSchema.safeParse({ childId: 'lia', pattern: Array.from({ length: 10 }, (_, i) => i) }).success).toBe(false);
  });

  it('vínculo do aparelho devolve o token e a data', () => {
    const linked = { token: 't', deviceId: 'd1', familyId: 'f1', linkedAt: '2027-01-10T12:00:00.000Z' };
    expect(linkDeviceResponseSchema.safeParse(linked).success).toBe(true);
    expect(linkDeviceResponseSchema.safeParse({ ...linked, token: '' }).success).toBe(false);
  });

  it('Crianças do aparelho trazem só o necessário para escolher quem entra', () => {
    const lia = { id: 'lia', nickname: 'Lia', avatarTone: 'tarde', hasPhoto: false, hasPattern: true, lockedUntil: null, signInWithoutPattern: false };
    expect(deviceChildrenResponseSchema.safeParse({ children: [lia] }).success).toBe(true);
    expect(deviceChildrenResponseSchema.safeParse({ children: [{ ...lia, lockedUntil: '2027-01-10T12:05:00.000Z' }] }).success).toBe(true);
    expect(deviceChildrenResponseSchema.safeParse({ children: [{ ...lia, avatarTone: 'roxo' }] }).success).toBe(false);
  });

  it('"Entrar sem desenho" é ligado ou desligado', () => {
    expect(setSignInWithoutPatternSchema.safeParse({ enabled: true }).success).toBe(true);
    expect(setSignInWithoutPatternSchema.safeParse({ enabled: 'sim' }).success).toBe(false);
  });
});
