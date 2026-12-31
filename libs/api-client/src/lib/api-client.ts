import {
  healthResponseSchema,
  meResponseSchema,
  problemSchema,
  type HealthResponse,
  type MeResponse,
  type Problem,
} from '@rotininha/contracts';
import { accessApi } from './access-api.ts';
import { myDayApi } from './my-day-api.ts';
import { preferencesApi } from './preferences-api.ts';

export interface ApiClientOptions {
  /** URL base da API em apps/web, ex.: https://rotininha.app */
  baseUrl: string;
  /** Injetável para testes; padrão é o fetch global. */
  fetch?: typeof fetch;
  /**
   * Cabeçalhos de cada pedido, lidos na hora: no mobile, o cookie da sessão (guardado pelo
   * @better-auth/expo) e o token do Aparelho vinculado.
   */
  headers?: () => Record<string, string> | Promise<Record<string, string>>;
}

/** Erro da API. Quando a resposta é problem+json (ADR-0021), traz o código estável e o corpo. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly problem: Problem | null;

  constructor(message: string, status: number, problem: Problem | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    this.code = problem?.code ?? null;
  }
}

/** Transporte comum dos módulos por contexto: URL base, cabeçalhos do pedido e erros em ApiError. */
export interface ApiHttp {
  /** Faz o pedido; resposta fora de 2xx vira ApiError. `body` vai como JSON. */
  request(method: string, path: string, body?: unknown): Promise<Response>;
  /** GET que devolve o JSON cru; quem chama valida com o schema do contracts. */
  getJson(path: string): Promise<unknown>;
}

export function createApiClient({ baseUrl, fetch: doFetch = fetch, headers }: ApiClientOptions) {
  const url = (path: string) => `${baseUrl.replace(/\/$/, '')}${path}`;

  async function request(method: string, path: string, body?: unknown): Promise<Response> {
    const extra = (await headers?.()) ?? {};
    const response = await doFetch(url(path), {
      method,
      headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...extra },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw await toApiError(method, path, response);
    return response;
  }

  const http: ApiHttp = { request, getJson: async (path) => (await request('GET', path)).json() };

  // Um módulo por contexto, cada um em arquivo próprio e numa linha própria aqui (menos conflito entre issues).
  return {
    async health(): Promise<HealthResponse> {
      return healthResponseSchema.parse(await http.getJson('/api/health'));
    },
    /** Quem é a pessoa da sessão: Responsável ou Criança. */
    async me(): Promise<MeResponse> {
      return meResponseSchema.parse(await http.getJson('/api/me'));
    },
    ...myDayApi(http),
    ...accessApi(http),
    ...preferencesApi(http),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

async function toApiError(method: string, path: string, response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const problem = problemSchema.safeParse(body);
  if (problem.success) return new ApiError(problem.data.detail, response.status, problem.data);
  return new ApiError(`${method} ${path} falhou`, response.status);
}
