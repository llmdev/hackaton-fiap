import type { TimeUpAlert } from '../../../domain/occurrence/entities/occurrence-timing.ts';

/**
 * Saída do Alerta "tempo esgotado" para todos os Responsáveis da Família. A central de Alertas em si
 * (guardar, mostrar, sumir quando alguém age) fica fora do core.
 */
export interface TimeUpAlerts {
  send(alert: TimeUpAlert): Promise<void>;
}
