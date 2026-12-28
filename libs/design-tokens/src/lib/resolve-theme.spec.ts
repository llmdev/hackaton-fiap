import { isThemeId, resolveThemeId, type ThemePalette } from './adapters.ts';

describe('resolveThemeId', () => {
  it('paleta clara ou escura', () => {
    expect(resolveThemeId({ palette: 'mar', colorMode: 'light', contrast: 'standard' })).toBe('mar');
    expect(resolveThemeId({ palette: 'bosque', colorMode: 'dark', contrast: 'standard' })).toBe('bosque-escuro');
  });

  it('o alto contraste vence a paleta', () => {
    expect(resolveThemeId({ palette: 'sol', colorMode: 'light', contrast: 'high' })).toBe('contraste');
    expect(resolveThemeId({ palette: 'mar', colorMode: 'dark', contrast: 'high' })).toBe('contraste-escuro');
  });

  it('toda paleta, em todo modo e contraste, é um tema que existe', () => {
    const palettes: ThemePalette[] = ['sol', 'mar', 'bosque'];
    for (const palette of palettes)
      for (const colorMode of ['light', 'dark'] as const)
        for (const contrast of ['standard', 'high'] as const) expect(isThemeId(resolveThemeId({ palette, colorMode, contrast }))).toBe(true);
  });
});
