import { DEFAULT_PREFERENCES } from '@rotininha/core';
import { childPreferencesSchema, preferencesFormSchema, updatePreferencesSchema } from './preferences.ts';

describe('schemas das preferências de acessibilidade', () => {
  it('resposta: a Criança não recebe "Entrar sem desenho"; o Responsável recebe', () => {
    expect(childPreferencesSchema.safeParse({ childId: 'lia', preferences: DEFAULT_PREFERENCES }).success).toBe(true);
    expect(childPreferencesSchema.safeParse({ childId: 'lia', preferences: DEFAULT_PREFERENCES, signInWithoutPattern: true }).success).toBe(true);
    expect(childPreferencesSchema.safeParse({ childId: 'lia', preferences: { ...DEFAULT_PREFERENCES, fontSize: 5 } }).success).toBe(false);
  });

  it('mudança parcial aceita qualquer preferência (quem recusa é o core) e barra chave desconhecida', () => {
    expect(updatePreferencesSchema.parse({ palette: 'mar' })).toEqual({ palette: 'mar' });
    expect(updatePreferencesSchema.safeParse({ fontSize: 4, signInWithoutPattern: true }).success).toBe(true);
    expect(updatePreferencesSchema.safeParse({ palette: 'contraste' }).success).toBe(false);
    expect(updatePreferencesSchema.safeParse({ theme: 'sol' }).success).toBe(false);
  });

  it('formulário: interruptor ausente é desligado e o alto contraste vira `contrast`', () => {
    expect(preferencesFormSchema.parse({ fontSize: '3', colorMode: 'dark', palette: 'bosque', highContrast: 'on', sound: 'on' })).toEqual({
      fontSize: 3,
      colorMode: 'dark',
      palette: 'bosque',
      contrast: 'high',
      dyslexiaFont: false,
      simpleMode: false,
      reducedMotion: false,
      sound: true,
      signInWithoutPattern: false,
    });
    expect(preferencesFormSchema.safeParse({ fontSize: '7', colorMode: 'light', palette: 'sol' }).success).toBe(false);
  });
});
