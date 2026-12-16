// Relatório legível dos sensores: ✓/✗ por regra no terminal e, no GitHub Actions, uma tabela no resumo do job.
import { appendFileSync } from 'node:fs';

const color = process.stdout.isTTY || process.env.GITHUB_ACTIONS ? (code, s) => `\x1b[${code}m${s}\x1b[0m` : (_c, s) => s;
export const green = (s) => color(32, s);
export const red = (s) => color(31, s);
export const dim = (s) => color(2, s);
export const bold = (s) => color(1, s);

// sections: [{ title, rows: [{ ok: true|false|null, label, detail }] }]; ok null = neutro (ainda não se aplica).
export function printReport(title, intro, sections) {
  const lines = [bold(title), dim(intro), ''];
  for (const s of sections) {
    lines.push(bold(s.title));
    for (const r of s.rows) {
      const mark = r.ok === null ? dim('○') : r.ok ? green('✓') : red('✗');
      lines.push(`  ${mark} ${r.label}${r.detail ? dim(`  ${r.detail}`) : ''}`);
    }
    lines.push('');
  }
  process.stdout.write(lines.join('\n'));

  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (!summary) return;
  const md = [`### ${title}`, '', `_${intro}_`, ''];
  for (const s of sections) {
    md.push(`**${s.title}**`, '', '| | Verificação | Detalhe |', '|---|---|---|');
    for (const r of s.rows) {
      const mark = r.ok === null ? '⚪' : r.ok ? '✅' : '❌';
      md.push(`| ${mark} | ${r.label.replaceAll('|', '\\|')} | ${(r.detail ?? '').replaceAll('|', '\\|')} |`);
    }
    md.push('');
  }
  appendFileSync(summary, `${md.join('\n')}\n`);
}
