/**
 * Chave de idempotência de um pedido feito pelo app (RF23, ADR-0034): 128 bits em hexadecimal.
 * O Hermes não tem `crypto.randomUUID` e o projeto não usa `expo-crypto`, então a chave junta o instante
 * (48 bits) com 80 bits de `Math.random`. Não é segredo: só precisa não repetir entre pedidos da mesma
 * criança. Gere uma por pedido e reaproveite a mesma nas novas tentativas desse pedido.
 */
export function newRequestKey(now: number = Date.now(), random: () => number = Math.random): string {
  const time = Math.floor(now).toString(16).padStart(12, '0').slice(-12);
  let rest = '';
  for (let chunk = 0; chunk < 5; chunk += 1) {
    rest += Math.floor(random() * 0x10000)
      .toString(16)
      .padStart(4, '0');
  }
  return time + rest;
}
