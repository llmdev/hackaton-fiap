// @vitest-environment node
// Testes negativos do sensor de camadas do FSD (ADR-0019, ADR-0023): cada regra precisa disparar
// (docs/harness/aprendizados.md). Arquivos de origem são virtuais; os alvos são slices reais do app.
import { ESLint } from 'eslint';
import { resolve } from 'node:path';

const webRoot = resolve(import.meta.dirname, '..');
const eslint = new ESLint({ cwd: webRoot });

async function boundaryErrors(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: resolve(webRoot, file) });
  return (result?.messages ?? []).filter((m) => m.ruleId?.startsWith('boundaries/')).map((m) => `${m.ruleId}: ${m.message}`);
}

const importing = (source: string) => `import * as probe from '${source}';\nexport const used = probe;\n`;

describe('sensor: camadas do FSD no web', () => {
  describe('barra', () => {
    it.each([
      ['shared importando widgets', 'src/shared/probe.ts', '@/widgets/guardian-shell'],
      ['entities importando pages', 'src/entities/probe/index.ts', '@/pages/week-preview'],
      ['widgets importando providers (camada de cima)', 'src/widgets/guardian-shell/ui/probe.ts', '@/providers'],
      ['uma slice importando outra da mesma camada', 'src/pages/week-preview/ui/probe.ts', '@/pages/guardian-area'],
      ['o roteador importando widgets direto', 'app/probe/page.tsx', '@/widgets/guardian-shell'],
    ])('%s', async (_case, file, source) => {
      const errors = await boundaryErrors(file, importing(source));
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatch(/^boundaries\/dependencies: Import proibido pelo FSD/);
      expect(errors[0]).toMatch(/ADR|adr\/0019/);
    });

    it('arquivo de código fora das camadas', async () => {
      const errors = await boundaryErrors('src/components/probe.ts', 'export const x = 1;\n');
      expect(errors).toEqual([expect.stringMatching(/^boundaries\/no-unknown-files/)]);
    });
  });

  describe('permite', () => {
    it.each([
      ['pages importando widgets', 'src/pages/week-preview/ui/probe.ts', '@/widgets/guardian-shell'],
      ['o roteador importando pages', 'app/probe/page.tsx', '@/pages/week-preview'],
      ['o roteador importando providers', 'app/probe/layout.tsx', '@/providers'],
      ['arquivo interno da mesma slice', 'src/widgets/guardian-shell/ui/probe.ts', '../model/nav-items.ts'],
      ['pacotes externos', 'src/shared/probe.ts', 'react'],
      ['libs do monorepo', 'src/entities/probe/index.ts', '@rotininha/ui-web'],
    ])('%s', async (_case, file, source) => {
      expect(await boundaryErrors(file, importing(source))).toEqual([]);
    });
  });
});
