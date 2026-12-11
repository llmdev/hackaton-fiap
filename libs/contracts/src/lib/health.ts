import { z } from 'zod';

/** GET /api/health — usado pelo mobile para checar se a API está no ar. */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
