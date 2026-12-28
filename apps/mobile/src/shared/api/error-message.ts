import { ApiError } from '@rotininha/api-client';
import { AuthRequestError } from './api.ts';

/** Textos para os códigos do Better Auth e do login da Criança, na voz do design system. */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha não conferem. Confira e tente de novo.',
  INVALID_EMAIL: 'Digite um e-mail válido, como nome@exemplo.com.',
  'pattern.wrong': 'Ops, não foi esse. Vamos tentar de novo?',
  'pattern.locked': 'Vamos dar uma pausa. Daqui a pouco você tenta de novo, ou chame um responsável.',
  'pattern.not-set': 'Ainda não há desenho para você. Peça a um responsável para criar o seu.',
  'device.not-linked': 'Este celular não está ligado a uma família. Peça a um responsável para ligar.',
};

const OFFLINE = 'Não deu para falar com o Rotininha agora. Confira a internet e tente de novo.';

/** Mensagem para a pessoa a partir de qualquer erro de pedido. Erros da API já vêm com o texto do servidor. */
export function errorMessage(error: unknown): string {
  if (error instanceof AuthRequestError) return MESSAGES[error.code] ?? (error.message || OFFLINE);
  if (error instanceof ApiError) return error.problem?.detail ?? OFFLINE;
  return OFFLINE;
}
