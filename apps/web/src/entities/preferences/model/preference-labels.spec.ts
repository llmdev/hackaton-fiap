import { FONT_SIZE_LEVELS, PALETTES } from '@rotininha/core';
import { FONT_SIZE_LABELS, PALETTE_LABELS, labelOptions } from './preference-labels.ts';

describe('nomes das preferências', () => {
  it('toda opção do core tem nome, na ordem do core', () => {
    expect(labelOptions(FONT_SIZE_LEVELS, FONT_SIZE_LABELS)).toEqual([
      { value: '1', label: 'Padrão' },
      { value: '2', label: 'Grande' },
      { value: '3', label: 'Maior' },
      { value: '4', label: 'Máxima' },
    ]);
    expect(labelOptions(PALETTES, PALETTE_LABELS).map((option) => option.label)).toEqual(['Sol', 'Mar', 'Bosque']);
  });
});
