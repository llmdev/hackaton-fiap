// Contas do seed usadas nos E2E. Espelham SEED_GUARDIANS e SEED_PASSWORD de
// apps/web/src/server/infrastructure/db/seed.ts: um projeto E2E não importa código do app (fronteiras do Nx),
// então se o seed mudar, mude aqui também. Os dados são fictícios.

/** Ana Silva: Responsável da Família Silva, com as Crianças Lia e Theo. */
export const ANA = { email: 'ana@exemplo.com', password: 'rotininha123' } as const;
