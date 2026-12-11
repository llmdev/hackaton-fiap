// Gera src/lib/generated.ts a partir de src/tokens.json.
// Uso: pnpm nx run design-tokens:generate   (ou: node libs/design-tokens/scripts/generate.ts)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSource, type DesignSystemJson } from '../src/lib/build-source.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = JSON.parse(readFileSync(join(root, 'src', 'tokens.json'), 'utf8')) as DesignSystemJson;
writeFileSync(join(root, 'src', 'lib', 'generated.ts'), buildSource(json));
console.log('design-tokens: src/lib/generated.ts atualizado');
