import { describe, expect, it } from 'vitest';
import { feedbackFor } from './sign-in-feedback.ts';

describe('retorno do login por padrão', () => {
  it('erro de desenho convida a tentar de novo, sem bronca', () => {
    expect(feedbackFor('pattern.wrong', null, 'x')).toEqual({ status: 'retry', message: 'Ops, não foi esse. Vamos tentar de novo?' });
  });

  it('pausa diz até que horas, no horário de São Paulo', () => {
    expect(feedbackFor('pattern.locked', '2027-01-10T15:05:00.000Z', 'x')).toEqual({
      status: 'locked',
      message: 'Vamos dar uma pausa. Às 12:05 você tenta de novo, ou chame um responsável.',
    });
  });

  it('outros erros usam a mensagem recebida', () => {
    expect(feedbackFor('device.not-linked', null, 'Peça a um responsável.')).toEqual({ status: 'retry', message: 'Peça a um responsável.' });
  });
});
