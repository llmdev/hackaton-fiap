// Fumaça do fluxo central no web (issue #29, fase 1): o Responsável entra, cria uma Tarefa para uma Criança
// e a vê na lista do período. Seletores por papel e rótulo acessíveis, como a pessoa usa a tela.
import { expect, test } from '@playwright/test';
import { ANA } from '../support/seed-accounts.ts';

test('o Responsável cria uma Tarefa e a vê na lista da Criança', async ({ page }) => {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(ANA.email);
  await page.getByLabel('Senha').fill(ANA.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);

  await page.goto('/tarefas');
  await page.getByRole('navigation', { name: 'Crianças' }).getByRole('link', { name: 'Theo' }).click();
  await expect(page.getByRole('link', { name: 'Theo' })).toHaveAttribute('aria-current', 'page');

  await page.getByRole('link', { name: 'Nova tarefa' }).click();
  await expect(page.getByRole('heading', { name: 'Nova tarefa' })).toBeVisible();
  await page.getByLabel('Nome da tarefa').fill('Regar as plantas');
  await page.getByRole('button', { name: 'Salvar tarefa' }).click();

  await expect(page.getByText('Tarefa salva')).toBeVisible();
  const morning = page.getByRole('region', { name: 'Manhã' });
  await expect(morning.getByRole('listitem').filter({ hasText: 'Regar as plantas' })).toBeVisible();

  // Gravou no banco: continua lá depois de recarregar a página.
  await page.reload();
  await expect(morning.getByRole('listitem').filter({ hasText: 'Regar as plantas' })).toBeVisible();
});
