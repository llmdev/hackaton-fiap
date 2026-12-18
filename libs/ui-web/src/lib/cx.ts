/** Junta nomes de classe, ignorando os vazios. */
export function cx(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(' ');
}
