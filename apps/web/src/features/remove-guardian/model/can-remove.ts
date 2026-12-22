/**
 * Quando o botão "Remover" aparece: nunca para quem está vendo (a lista não oferece remover a si mesmo)
 * e nunca quando só há um Responsável. O core recusa o último de qualquer forma (CA-002-05).
 */
export function canRemoveGuardian(guardianCount: number, isMe: boolean): boolean {
  return guardianCount > 1 && !isMe;
}
