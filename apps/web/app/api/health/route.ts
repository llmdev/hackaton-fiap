import { healthResponseSchema, type HealthResponse } from '@rotininha/contracts';

// Exemplo do padrão de API (ADR-0003): a resposta passa pelo schema de @rotininha/contracts.
export function GET(): Response {
  const body: HealthResponse = healthResponseSchema.parse({ status: 'ok', timestamp: new Date().toISOString() });
  return Response.json(body);
}
