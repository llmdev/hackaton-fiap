// @vitest-environment node
import { isReservedEmail } from './reserved-email.ts';

describe('e-mail reservado da Criança', () => {
  it('reconhece o domínio sintético, sem diferenciar maiúsculas nem espaços', () => {
    expect(isReservedEmail('abc@crianca.rotininha.invalid')).toBe(true);
    expect(isReservedEmail('  ABC@Crianca.Rotininha.Invalid ')).toBe(true);
  });

  it('deixa passar e-mails comuns e valores que não são texto', () => {
    expect(isReservedEmail('ana@exemplo.com')).toBe(false);
    expect(isReservedEmail('ana@crianca.rotininha.invalid.com')).toBe(false);
    expect(isReservedEmail(undefined)).toBe(false);
    expect(isReservedEmail(42)).toBe(false);
  });
});
