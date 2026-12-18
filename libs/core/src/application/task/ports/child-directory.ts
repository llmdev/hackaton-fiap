/** O que a Tarefa precisa saber da Família: quais Crianças ela tem. */
export interface ChildDirectory {
  listChildIds(familyId: string): Promise<string[]>;
}
