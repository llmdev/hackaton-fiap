import { defaultPreferences, paletteSchema } from '@rotininha/contracts';
import { isThemeId } from '@rotininha/design-tokens';
import { describe, expect, it } from 'vitest';
import { statusBarStyle, toThemeOptions } from './to-theme-options.ts';

describe('preferências viram tema', () => {
  it('fonte, leitura e tema saem das preferências', () => {
    expect(toThemeOptions({ ...defaultPreferences, fontSize: 3, palette: 'mar', colorMode: 'dark', dyslexiaFont: true })).toEqual({
      themeId: 'mar-escuro',
      fontScale: 3,
      reading: true,
    });
    expect(toThemeOptions({ ...defaultPreferences, contrast: 'high', palette: 'bosque' }).themeId).toBe('contraste');
  });

  it('toda paleta das preferências existe no design system, nos dois modos e contrastes', () => {
    for (const palette of paletteSchema.options)
      for (const colorMode of ['light', 'dark'] as const)
        for (const contrast of ['standard', 'high'] as const) {
          expect(isThemeId(toThemeOptions({ ...defaultPreferences, palette, colorMode, contrast }).themeId)).toBe(true);
        }
  });

  it('a barra de status acompanha o modo', () => {
    expect(statusBarStyle('sol')).toBe('dark');
    expect(statusBarStyle('contraste-escuro')).toBe('light');
  });
});
