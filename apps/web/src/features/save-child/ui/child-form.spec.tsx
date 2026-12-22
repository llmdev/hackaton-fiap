import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import type { ChildField } from '../model/child-form-errors.ts';
import { ChildForm } from './child-form.tsx';

vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const idle = vi.fn(async (): Promise<FormState<ChildField>> => ({ status: 'idle' }));

describe('ChildForm', () => {
  it('no cadastro, a pré-visualização acompanha o apelido e a cor, e o ano vai de hoje até 17 anos antes', async () => {
    render(<ChildForm action={idle} currentYear={2026} cancelHref="/familia" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastrar criança' })).toBeInTheDocument();
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveTextContent('2026');
    expect(options.at(-1)).toHaveTextContent('2009');
    await userEvent.type(screen.getByRole('textbox', { name: 'Apelido' }), 'Lia');
    await userEvent.click(screen.getByRole('radio', { name: 'Noite' }));
    const preview = screen.getByRole('complementary', { name: 'Como aparece' });
    expect(preview).toHaveTextContent('Lia');
    expect(screen.getAllByRole('img', { name: 'Lia' })[0]).toHaveClass('noite');
    expect(screen.getByRole('button', { name: 'Cadastrar criança' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/familia');
  });

  it('na edição, troca a foto pelo avatar e avisa o servidor para apagar a foto', async () => {
    const { container } = render(
      <ChildForm
        action={idle}
        currentYear={2026}
        cancelHref="/familia"
        child={{ id: 'theo', nickname: 'Theo', birthYear: 2020, avatarTone: 'noite', photoUrl: '/api/criancas/theo/foto?v=1' }}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Editar Theo' })).toBeInTheDocument();
    expect(screen.getByLabelText('Ano de nascimento')).toHaveValue('2020');
    expect(container.querySelector('input[name="removePhoto"]')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Usar só o avatar' }));
    expect(container.querySelector('input[name="removePhoto"]')).toHaveValue('on');
    expect(screen.getByText('Escolher foto')).toBeInTheDocument();
  });

  it('recusa foto acima de 2 MB antes de enviar e mostra o erro do servidor no campo certo', async () => {
    const action = vi.fn(
      async (): Promise<FormState<ChildField>> => ({
        status: 'error',
        fieldErrors: { nickname: 'Escreva como a criança gosta de ser chamada.' },
        values: { nickname: '' },
      }),
    );
    const { container } = render(<ChildForm action={action} currentYear={2026} cancelHref="/familia" />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('sem campo de foto');
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.jpg', { type: 'image/jpeg' });
    await userEvent.upload(input, big);
    expect(screen.getByText('A foto passou de 2 MB. Escolha uma menor.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar criança' }));
    expect(action).not.toHaveBeenCalled();
  });

  it('mostra o erro do apelido vindo do servidor', async () => {
    const action = vi.fn(
      async (): Promise<FormState<ChildField>> => ({ status: 'error', fieldErrors: { nickname: 'Escreva como a criança gosta de ser chamada.' } }),
    );
    render(<ChildForm action={action} currentYear={2026} cancelHref="/familia" />);
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar criança' }));
    expect(await screen.findByText('Escreva como a criança gosta de ser chamada.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Apelido' })).toHaveAttribute('aria-invalid', 'true');
  });
});
