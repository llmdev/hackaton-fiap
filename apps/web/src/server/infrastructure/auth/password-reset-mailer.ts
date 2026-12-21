/**
 * Entrega do link de troca de senha. O MVP ainda não tem provedor de e-mail (ADR-0026, Proposta):
 * por enquanto o link sai no log do servidor, e quem cuida do ambiente repassa à pessoa.
 */
export interface PasswordResetMailer {
  send(message: { readonly to: string; readonly name: string; readonly url: string }): Promise<void>;
}

export const logPasswordResetMailer: PasswordResetMailer = {
  async send({ to, url }) {
    console.info(`[rotininha] Link de troca de senha para ${to}: ${url}`);
  },
};
