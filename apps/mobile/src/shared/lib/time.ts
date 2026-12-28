/** Horário em "12:05", sempre no fuso de São Paulo (spec 002, Tempo), qualquer que seja o do aparelho. */
export function formatTimeSaoPaulo(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
}
