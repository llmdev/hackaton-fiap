/**
 * Pedidos de ajuda da criança ("Preciso de ajuda"), vistos pelo domínio de habilidade: só interessa se
 * houve pedido numa Ocorrência, porque ele tira o bônus de autonomia do dia. O pedido em si (chat e
 * Alerta) é da issue #25; até lá, o adaptador responde que não houve pedido.
 */
export interface HelpRequests {
  askedForHelp(occurrenceId: string): Promise<boolean>;
}
