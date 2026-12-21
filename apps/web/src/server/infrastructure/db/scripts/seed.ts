// pnpm db:seed — apaga os dados do banco de DATABASE_URL e grava os dados fictícios.
// Recusa o driver do Neon (produção) sem --force, para não apagar dados reais por engano.
import { connectDatabase, databaseConfigFromEnv } from '../client.ts';
import { SEED_GUARDIANS, SEED_OPEN_INVITE, SEED_PASSWORD, seedDatabase } from '../seed.ts';

const config = databaseConfigFromEnv();
if (config.driver === 'neon' && !process.argv.includes('--force')) {
  console.error('O seed apaga todos os dados. Com DATABASE_DRIVER=neon (produção), rode com --force se for mesmo isso.');
  process.exit(1);
}

const connection = connectDatabase(config);
try {
  const result = await seedDatabase(connection.db);
  console.log('Seed gravado:');
  console.log(`  Família Silva (${result.silvaFamilyId}): ${SEED_GUARDIANS.ana.name} e ${SEED_GUARDIANS.bruno.name}; Crianças Lia e Theo`);
  console.log(`  Família Souza (${result.souzaFamilyId}): ${SEED_GUARDIANS.carla.name}; Criança Davi`);
  console.log(`  Convite aberto da Família Silva: ${SEED_OPEN_INVITE}`);
  console.log(`  Entrar: ${Object.values(SEED_GUARDIANS).map((guardian) => guardian.email).join(', ')} (senha ${SEED_PASSWORD})`);
} finally {
  await connection.close();
}
