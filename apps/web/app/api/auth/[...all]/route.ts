// Endpoints do Better Auth (ADR-0017). O servidor é montado na primeira chamada, não no build.
import { getServer } from '@/server/app-server';

export const GET = (request: Request): Promise<Response> => getServer().auth.handler(request);
export const POST = (request: Request): Promise<Response> => getServer().auth.handler(request);
