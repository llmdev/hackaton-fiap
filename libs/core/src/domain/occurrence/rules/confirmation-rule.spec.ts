import { needsConfirmation } from './confirmation-rule.ts';

describe('forma de confirmação', () => {
  it('confirmação do responsável sempre pede confirmação, qualquer que seja o nível', () => {
    expect(needsConfirmation({ kind: 'guardian' }, 1)).toBe(true);
    expect(needsConfirmation({ kind: 'guardian' }, 5)).toBe(true);
  });

  it('autônoma nunca pede confirmação', () => {
    expect(needsConfirmation({ kind: 'autonomous' }, 1)).toBe(false);
  });

  it('por nível pede confirmação só abaixo do nível escolhido', () => {
    const byLevel3 = { kind: 'by-level', level: 3 } as const;
    expect(needsConfirmation(byLevel3, 1)).toBe(true);
    expect(needsConfirmation(byLevel3, 2)).toBe(true);
    expect(needsConfirmation(byLevel3, 3)).toBe(false);
    expect(needsConfirmation(byLevel3, 5)).toBe(false);
  });
});
