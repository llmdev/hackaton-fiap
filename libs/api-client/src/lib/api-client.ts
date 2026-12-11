import { healthResponseSchema, type HealthResponse } from '@rotininha/contracts';

export interface ApiClientOptions {
  /** URL base da API em apps/web, ex.: https://rotininha.app */
  baseUrl: string;
  /** Injetável para testes; padrão é o fetch global. */
  fetch?: typeof fetch;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApiClient({ baseUrl, fetch: doFetch = fetch }: ApiClientOptions) {
  const url = (path: string) => `${baseUrl.replace(/\/$/, '')}${path}`;

  async function getJson(path: string): Promise<unknown> {
    const response = await doFetch(url(path), { headers: { accept: 'application/json' } });
    if (!response.ok) throw new ApiError(`GET ${path} falhou`, response.status);
    return response.json();
  }

  return {
    async health(): Promise<HealthResponse> {
      return healthResponseSchema.parse(await getJson('/api/health'));
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
