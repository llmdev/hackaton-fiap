// Sensor do harness: cor literal em arquivos .css (ADR-0005, ADR-0010, ADR-0011).
// Só regras próprias, sem preset de estilo: o objetivo é barrar valores fora do design system, não formatar.
// Teste negativo que prova cada regra: apps/web/sensors/stylelint.spec.ts.

const FIX =
  'POR QUÊ: o design system compartilha só tokens (docs/adr/0005-design-system-somente-tokens-compartilhados.md). ' +
  'COMO CORRIGIR: use a variável do DS, ex.: var(--primary), var(--ink), var(--line-strong); veja o uso de cada cor em colorUsage (libs/design-tokens). ' +
  'Se a cor não existir, ela nasce no design system, nunca no CSS.';

/** @type {import('stylelint').Config} */
export default {
  ignoreFiles: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/coverage/**', '**/test-output/**'],
  rules: {
    'color-no-hex': [true, { message: (hex) => `Cor hex literal "${hex}". ${FIX}` }],
    'color-named': ['never', { message: (name) => `Cor por nome "${name}". ${FIX}` }],
    'function-disallowed-list': [
      ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'],
      { message: (fn) => `Função de cor literal "${fn}()". ${FIX}` },
    ],
  },
};
