import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { PhotoField } from './photo-field.tsx';

const base = {
  label: 'Foto (opcional)',
  accept: 'image/jpeg,image/png,image/webp',
  maxBytes: 10,
  tooLargeMessage: 'A foto passou do limite.',
  removeLabel: 'Tirar a foto',
  hint: 'JPEG, PNG ou WebP.',
};

describe('PhotoField', () => {
  it('sem foto, oferece escolher e mostra a dica', () => {
    const { container } = render(<PhotoField {...base} />);
    expect(screen.getByText('Escolher foto')).toBeInTheDocument();
    expect(screen.getByText('JPEG, PNG ou WebP.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tirar a foto' })).toBeNull();
    expect(container.querySelector('input[type="file"]')).toHaveAttribute('name', 'photo');
  });

  it('com foto guardada, tirar a foto pede ao servidor para apagar e avisa a pré-visualização', async () => {
    const onChange = vi.fn();
    const { container } = render(<PhotoField {...base} currentUrl="/api/familia/foto?v=1" onChange={onChange} />);
    expect(screen.getByText('Trocar foto')).toBeInTheDocument();
    expect(container.querySelector('input[name="removePhoto"]')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Tirar a foto' }));
    expect(container.querySelector('input[name="removePhoto"]')).toHaveValue('on');
    expect(onChange).toHaveBeenLastCalledWith({ url: null, invalid: false });
    expect(screen.getByText('Escolher foto')).toBeInTheDocument();
  });

  it('recusa foto acima do limite antes de enviar', async () => {
    const onChange = vi.fn();
    const { container } = render(<PhotoField {...base} onChange={onChange} />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('sem campo de foto');
    await userEvent.upload(input, new File([new Uint8Array(11)], 'grande.png', { type: 'image/png' }));
    expect(screen.getByText('A foto passou do limite.')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).toHaveBeenLastCalledWith({ url: null, invalid: true });
  });

  it('mostra o erro do servidor no lugar da dica', () => {
    render(<PhotoField {...base} error="Use uma foto em JPEG, PNG ou WebP." />);
    expect(screen.getByText('Use uma foto em JPEG, PNG ou WebP.')).toBeInTheDocument();
    expect(screen.queryByText('JPEG, PNG ou WebP.')).toBeNull();
  });
});
