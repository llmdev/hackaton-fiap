import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import type { FamilyField } from '../model/family-form-errors.ts';
import { FamilyForm } from './family-form.tsx';

vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const idle = vi.fn(async (): Promise<FormState<FamilyField>> => ({ status: 'idle' }));

describe('FamilyForm', () => {
  it('começa com o nome atual e a pré-visualização acompanha o que se digita', async () => {
    render(<FamilyForm action={idle} family={{ name: 'Família Silva', photoUrl: null }} cancelHref="/familia" />);
    const field = screen.getByRole('textbox', { name: 'Nome da família' });
    expect(field).toHaveValue('Família Silva');
    await userEvent.clear(field);
    await userEvent.type(field, 'Casa da Vó');
    expect(screen.getByRole('complementary', { name: 'Como aparece' })).toHaveTextContent('Casa da Vó');
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/familia');
  });

  it('com foto, tirar a foto pede ao servidor para apagar', async () => {
    const { container } = render(<FamilyForm action={idle} family={{ name: 'Família Silva', photoUrl: '/api/familia/foto?v=1' }} cancelHref="/familia" />);
    await userEvent.click(screen.getByRole('button', { name: 'Tirar a foto' }));
    expect(container.querySelector('input[name="removePhoto"]')).toHaveValue('on');
  });

  it('mostra o erro do nome vindo do servidor', async () => {
    const action = vi.fn(async (): Promise<FormState<FamilyField>> => ({ status: 'error', fieldErrors: { name: 'Dê um nome para a família.' } }));
    render(<FamilyForm action={action} family={{ name: 'Família Silva', photoUrl: null }} cancelHref="/familia" />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dê um nome para a família.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nome da família' })).toHaveAttribute('aria-invalid', 'true');
  });
});
