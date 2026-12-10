#!/usr/bin/env node
// Sensor computacional: valida a documentação do Rotininha (ADRs, specs de feature e links).
// Uso: node scripts/harness/check-docs.mjs
// Regras justificadas em docs/adr/0001-* e docs/adr/0007-*.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ADR_STATUS = /^- \*\*Status:\*\* (Proposta|Aceita|Descontinuada|Substituída por ADR-\d{4})\s*$/m;
const FEATURE_STATUS = /^- \*\*Status:\*\* (Rascunho|Validada|Em andamento|Concluída)\s*$/m;

function error(rule, file, what, why, fix) {
  return { rule, file, what, why, fix };
}

function walkMarkdown(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkMarkdown(full, out);
    else if (name.endsWith('.md')) out.push(full);
  }
  return out;
}

function stripCode(md) {
  return md.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

function checkLinks(root, files) {
  const errors = [];
  for (const file of files) {
    const text = stripCode(readFileSync(file, 'utf8'));
    for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = decodeURIComponent(target.split('#')[0]);
      if (!path) continue;
      if (!existsSync(resolve(dirname(file), path))) {
        errors.push(error(
          'link-quebrado', relative(root, file).replaceAll('\\', '/'),
          `O link "${target}" aponta para um arquivo que não existe.`,
          'Docs são o contexto dos agentes; um link quebrado esconde informação (ADR-0001).',
          'Corrija o caminho (relativo ao arquivo atual), crie o arquivo de destino ou remova o link.',
        ));
      }
    }
  }
  return errors;
}

function checkAdrs(root) {
  const errors = [];
  const dir = join(root, 'docs', 'adr');
  if (!existsSync(dir)) return errors;
  const indexPath = join(dir, 'README.md');
  const index = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
  const seen = new Map();
  const numbers = [];

  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.md') || name === 'README.md' || name === 'template.md') continue;
    const rel = `docs/adr/${name}`;
    const m = name.match(/^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/);
    if (!m) {
      errors.push(error('adr-nome', rel,
        'Nome de arquivo fora do padrão.',
        'ADRs são numerados em sequência e nomeados em kebab-case (ADR-0001).',
        'Renomeie para NNNN-slug-em-kebab-case.md (4 dígitos, minúsculas, sem acentos).'));
      continue;
    }
    const num = m[1];
    if (seen.has(num)) {
      errors.push(error('adr-numero-duplicado', rel,
        `O número ${num} já é usado por ${seen.get(num)}.`,
        'Cada decisão tem um número único (ADR-0001).',
        'Use o próximo número livre do índice docs/adr/README.md.'));
    }
    seen.set(num, rel);
    numbers.push(Number(num));

    const text = readFileSync(join(dir, name), 'utf8');
    const title = text.match(/^# ADR-(\d{4}): .+$/m);
    if (!title || title[1] !== num) {
      errors.push(error('adr-titulo', rel,
        `A primeira linha deve ser "# ADR-${num}: <título>".`,
        'O título liga o arquivo ao número da decisão (ADR-0001).',
        `Ajuste o título para "# ADR-${num}: ...".`));
    }
    const status = text.match(ADR_STATUS);
    if (!status) {
      errors.push(error('adr-status', rel,
        'Linha de status ausente ou com valor inválido.',
        'Agentes usam o status para saber se a decisão vale (ADR-0001).',
        'Use "- **Status:** Proposta", "Aceita", "Descontinuada" ou "Substituída por ADR-NNNN".'));
    } else {
      const sup = status[1].match(/ADR-(\d{4})/);
      if (sup && !readdirSync(dir).some((f) => f.startsWith(`${sup[1]}-`))) {
        errors.push(error('adr-substituta-inexistente', rel,
          `Diz ser substituída por ADR-${sup[1]}, que não existe.`,
          'Uma decisão substituída precisa apontar para a decisão que vale agora (ADR-0001).',
          `Crie o ADR-${sup[1]} ou corrija o número.`));
      }
    }
    for (const section of ['## Contexto', '## Decisão', '## Consequências']) {
      if (!new RegExp(`^${section}\\s*$`, 'm').test(text)) {
        errors.push(error('adr-secao', rel,
          `Falta a seção "${section}".`,
          'Todo ADR registra contexto, decisão e consequências (template em docs/adr/template.md).',
          `Adicione a seção "${section}".`));
      }
    }

    const row = index.split('\n').find((l) => l.trim().startsWith('|') && l.includes(`](${name})`));
    if (!row) {
      errors.push(error('adr-fora-do-indice', rel,
        'O ADR não está listado em docs/adr/README.md.',
        'O índice é como agentes descobrem as decisões (ADR-0001).',
        `Adicione uma linha "| [${num}](${name}) | <decisão> | <status> |" na tabela do índice.`));
    } else if (status) {
      const cells = row.split('|').map((c) => c.trim()).filter(Boolean);
      const indexStatus = cells[cells.length - 1] ?? '';
      const fileStatus = status[1].split(' ')[0];
      if (!indexStatus.startsWith(fileStatus)) {
        errors.push(error('adr-status-divergente', rel,
          `Status no arquivo ("${status[1]}") diferente do índice ("${indexStatus}").`,
          'Índice e ADR precisam concordar, senão o agente segue a decisão errada.',
          'Atualize a coluna de status em docs/adr/README.md.'));
      }
    }
  }

  numbers.sort((a, b) => a - b);
  numbers.forEach((n, i) => {
    if (n !== i + 1) {
      errors.push(error('adr-sequencia', 'docs/adr',
        `A numeração tem um buraco ou não começa em 0001 (esperado ${String(i + 1).padStart(4, '0')}, encontrado ${String(n).padStart(4, '0')}).`,
        'ADRs são numerados em sequência (ADR-0001).',
        'Renumere o ADR novo para o próximo número livre.'));
    }
  });
  return [...new Map(errors.map((e) => [e.rule + e.file + e.what, e])).values()];
}

function checkFeatures(root) {
  const errors = [];
  const dir = join(root, 'docs', 'features');
  if (!existsSync(dir)) return errors;
  const indexPath = join(dir, 'README.md');
  const index = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.md') || name === 'README.md' || name === 'template.md') continue;
    const rel = `docs/features/${name}`;
    const m = name.match(/^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/);
    if (!m) {
      errors.push(error('feature-nome', rel, 'Nome de arquivo fora do padrão.',
        'Specs são numeradas (docs/features/README.md).',
        'Renomeie para NNN-slug-em-kebab-case.md (3 dígitos).'));
      continue;
    }
    const text = readFileSync(join(dir, name), 'utf8');
    if (!new RegExp(`^# Feature ${m[1]}: .+$`, 'm').test(text)) {
      errors.push(error('feature-titulo', rel, `A primeira linha deve ser "# Feature ${m[1]}: <nome>".`,
        'O título liga o arquivo ao número da spec.', `Ajuste o título para "# Feature ${m[1]}: ...".`));
    }
    if (!FEATURE_STATUS.test(text)) {
      errors.push(error('feature-status', rel, 'Linha de status ausente ou inválida.',
        'Agentes só implementam specs Validadas (docs/features/README.md).',
        'Use "- **Status:** Rascunho", "Validada", "Em andamento" ou "Concluída".'));
    }
    if (!/^## Critérios de aceitação\s*$/m.test(text)) {
      errors.push(error('feature-criterios', rel, 'Falta a seção "## Critérios de aceitação".',
        'Os critérios são o guide do comportamento e a base dos testes (ADR-0007).',
        'Adicione critérios no formato "Dado / quando / então".'));
    }
    if (!index.includes(`](${name})`)) {
      errors.push(error('feature-fora-do-indice', rel, 'A spec não está listada em docs/features/README.md.',
        'O índice é como agentes descobrem as specs.', `Adicione uma linha com o link [${m[1]}](${name}) na tabela.`));
    }
  }
  return errors;
}

export function checkDocs(root) {
  const files = [
    join(root, 'AGENTS.md'),
    join(root, 'CLAUDE.md'),
    ...walkMarkdown(join(root, 'docs')),
  ].filter(existsSync);
  const errors = [];
  if (!existsSync(join(root, 'AGENTS.md'))) {
    errors.push(error('agents-ausente', 'AGENTS.md', 'AGENTS.md não existe na raiz.',
      'É o ponto de entrada de todo agente (ADR-0001).', 'Recrie o AGENTS.md.'));
  }
  errors.push(...checkLinks(root, files), ...checkAdrs(root), ...checkFeatures(root));
  return errors;
}

export function formatErrors(errors) {
  return errors
    .map((e) => `✗ [${e.rule}] ${e.file}\n  O QUE: ${e.what}\n  POR QUÊ: ${e.why}\n  COMO CORRIGIR: ${e.fix}`)
    .join('\n\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const errors = checkDocs(root);
  if (errors.length) {
    console.error(`check-docs: ${errors.length} problema(s) na documentação\n\n${formatErrors(errors)}`);
    process.exit(1);
  }
  console.log('check-docs: ok');
}
