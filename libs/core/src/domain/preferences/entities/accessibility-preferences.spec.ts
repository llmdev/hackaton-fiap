import { DEFAULT_PREFERENCES, applyPreferenceChanges, isPreferenceName } from './accessibility-preferences.ts';

describe('Preferências de acessibilidade', () => {
  it('o padrão é fonte 1, contraste padrão, claro, paleta Sol e som ligado', () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      fontSize: 1,
      contrast: 'standard',
      colorMode: 'light',
      palette: 'sol',
      dyslexiaFont: false,
      simpleMode: false,
      reducedMotion: false,
      sound: true,
    });
  });

  it('aplica só o que mudou e ignora valores ausentes', () => {
    const next = applyPreferenceChanges(DEFAULT_PREFERENCES, { fontSize: 3, palette: 'mar', sound: undefined, dyslexiaFont: true });
    expect(next).toEqual({ ...DEFAULT_PREFERENCES, fontSize: 3, palette: 'mar', dyslexiaFont: true });
    expect(DEFAULT_PREFERENCES.fontSize).toBe(1);
  });

  it.each([
    ['fontSize', 5],
    ['fontSize', '2'],
    ['contrast', 'altissimo'],
    ['colorMode', 'sepia'],
    ['palette', 'contraste'],
    ['simpleMode', 'sim'],
    ['sound', 1],
  ])('recusa %s = %j com preferences.invalid', (name, value) => {
    expect(() => applyPreferenceChanges(DEFAULT_PREFERENCES, { [name]: value })).toThrow(expect.objectContaining({ code: 'preferences.invalid' }));
  });

  it('recusa um nome que não é preferência', () => {
    const changes = JSON.parse('{"theme":"sol"}') as Record<string, unknown>;
    expect(() => applyPreferenceChanges(DEFAULT_PREFERENCES, changes)).toThrow(expect.objectContaining({ code: 'preferences.invalid' }));
    expect(isPreferenceName('palette')).toBe(true);
    expect(isPreferenceName('toString')).toBe(false);
  });
});
