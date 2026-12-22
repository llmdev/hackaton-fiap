import { matchesNickname } from './confirmation.ts';

describe('matchesNickname', () => {
  it('ignora maiúsculas e espaços sobrando, como o core', () => {
    expect(matchesNickname('  ana   CLARA ', 'Ana Clara')).toBe(true);
    expect(matchesNickname('Ana', 'Ana Clara')).toBe(false);
    expect(matchesNickname('   ', '')).toBe(false);
  });
});
