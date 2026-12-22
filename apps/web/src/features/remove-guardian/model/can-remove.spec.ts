import { canRemoveGuardian } from './can-remove.ts';

describe('canRemoveGuardian', () => {
  it('CA-002-05: some quando só há um Responsável e nunca aparece para quem está vendo', () => {
    expect(canRemoveGuardian(1, false)).toBe(false);
    expect(canRemoveGuardian(2, true)).toBe(false);
    expect(canRemoveGuardian(2, false)).toBe(true);
  });
});
