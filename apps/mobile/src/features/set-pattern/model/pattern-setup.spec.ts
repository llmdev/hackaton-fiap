import { describe, expect, it } from 'vitest';
import { afterDrawing, initialPatternSetup, stepText } from './pattern-setup.ts';

describe('cadastro do Padrão de desenho', () => {
  it('pede o mesmo desenho duas vezes e só então salva', () => {
    const confirm = afterDrawing(initialPatternSetup, [0, 3, 6, 7]);
    expect(confirm).toMatchObject({ step: 'confirm', save: null });
    expect(afterDrawing(confirm, [0, 3, 6, 7])).toMatchObject({ step: 'saving', save: [0, 3, 6, 7] });
  });

  it('desenhos diferentes recomeçam do zero; a ordem conta', () => {
    const confirm = afterDrawing(initialPatternSetup, [0, 3, 6, 7]);
    const mismatch = afterDrawing(confirm, [7, 6, 3, 0]);
    expect(mismatch).toMatchObject({ step: 'mismatch', first: null, save: null });
    expect(afterDrawing(mismatch, [1, 2, 5, 8])).toMatchObject({ step: 'confirm', first: [1, 2, 5, 8] });
  });

  it('tem um texto para cada passo', () => {
    expect(stepText('saved', 'Lia')).toBe('Desenho salvo. Lia já pode entrar com ele.');
    expect(stepText('confirm', 'Lia')).toBe('Agora desenhe o mesmo caminho de novo.');
  });
});
