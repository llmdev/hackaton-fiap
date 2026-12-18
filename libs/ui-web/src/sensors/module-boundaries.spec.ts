// @vitest-environment node
// Teste negativo do sensor "libs de UI só importam tokens" (ADR-0014; regra em eslint.config.mjs da raiz).
// Um sensor só conta como ativo se provamos que ele dispara (docs/harness/aprendizados.md).
import { ESLint } from 'eslint';
import { resolve } from 'node:path';

const libRoot = resolve(import.meta.dirname, '..', '..');
const eslint = new ESLint({ cwd: libRoot });

async function boundaryErrors(code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: resolve(libRoot, 'src/lib/probe.tsx') });
  return (result?.messages ?? [])
    .filter((m) => m.ruleId === '@nx/enforce-module-boundaries')
    .map((m) => m.message);
}

describe('sensor: fronteiras da ui-web (type:ui)', () => {
  it('barra next/* numa lib de UI', async () => {
    const errors = await boundaryErrors("import Link from 'next/link';\nexport const X = Link;\n");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/next\/link/);
  });

  it('barra lib que não é de tokens, como o core', async () => {
    const errors = await boundaryErrors("import * as core from '@rotininha/core';\nexport const X = core;\n");
    expect(errors.length).toBeGreaterThan(0);
  });

  it('barra os contratos da API', async () => {
    const errors = await boundaryErrors("import * as contracts from '@rotininha/contracts';\nexport const X = contracts;\n");
    expect(errors.length).toBeGreaterThan(0);
  });

  it('permite os tokens do design system', async () => {
    const errors = await boundaryErrors("import { spacing } from '@rotininha/design-tokens';\nexport const X = spacing;\n");
    expect(errors).toEqual([]);
  });
});
