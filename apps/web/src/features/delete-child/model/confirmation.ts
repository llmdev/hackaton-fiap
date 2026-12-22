/** Mesma regra do core (assertDeletionConfirmed): ignora maiúsculas e espaços sobrando. */
export function matchesNickname(typed: string, nickname: string): boolean {
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  return normalize(typed) !== '' && normalize(typed) === normalize(nickname);
}
