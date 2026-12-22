import {
  deviceChildrenResponseSchema,
  healthResponseSchema,
  linkDeviceResponseSchema,
  meResponseSchema,
  problemSchema,
  type DeviceChildrenResponse,
  type HealthResponse,
  type LinkDeviceResponse,
  type MeResponse,
  type Problem,
} from '@rotininha/contracts';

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

  const getJson = async (path: string): Promise<unknown> => (await request('GET', path)).json();

  return {
    async health(): Promise<HealthResponse> {
      return healthResponseSchema.parse(await getJson('/api/health'));
    },
    /** Quem é a pessoa da sessão: Responsável ou Criança. */
    async me(): Promise<MeResponse> {
      return meResponseSchema.parse(await getJson('/api/me'));
    },
    /** Vincula o aparelho à Família do Responsável logado. Guarde o token: ele só vem agora. */
    async linkDevice(): Promise<LinkDeviceResponse> {
      return linkDeviceResponseSchema.parse(await (await request('POST', '/api/aparelhos')).json());
    },
    async unlinkDevice(): Promise<void> {
      await request('DELETE', '/api/aparelhos');
    },
    /** Crianças da Família do aparelho vinculado (exige o cabeçalho do token do aparelho). */
    async deviceChildren(): Promise<DeviceChildrenResponse> {
      return deviceChildrenResponseSchema.parse(await getJson('/api/aparelho/criancas'));
    },
    async setChildPattern(childId: string, pattern: readonly number[]): Promise<void> {
      await request('PUT', `/api/criancas/${encodeURIComponent(childId)}/padrao`, { pattern });
    },
    async unlockChildPattern(childId: string): Promise<void> {
      await request('POST', `/api/criancas/${encodeURIComponent(childId)}/padrao/destravar`);
    },
    async setSignInWithoutPattern(childId: string, enabled: boolean): Promise<void> {
      await request('PUT', `/api/criancas/${encodeURIComponent(childId)}/entrar-sem-desenho`, { enabled });
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

async function toApiError(method: string, path: string, response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const problem = problemSchema.safeParse(body);
  if (problem.success) return new ApiError(problem.data.detail, response.status, problem.data);
  return new ApiError(`${method} ${path} falhou`, response.status);
}
