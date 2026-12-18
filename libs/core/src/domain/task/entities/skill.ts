/**
 * Habilidades: lista fixa, sem cadastro de novas (spec 001).
 * Autocuidado, Organização, Estudos, Casa, Convivência e Corpo em movimento.
 */
export const SKILLS = ['self-care', 'organization', 'studies', 'home', 'social', 'movement'] as const;

export type Skill = (typeof SKILLS)[number];

export function isSkill(value: string): value is Skill {
  return (SKILLS as readonly string[]).includes(value);
}
