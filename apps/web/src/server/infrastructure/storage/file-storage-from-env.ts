import { join } from 'node:path';
import type { FileStorage } from '@rotininha/core';
import { LocalFileStorage } from './local-file-storage.ts';
import { VercelBlobFileStorage } from './vercel-blob-file-storage.ts';

/**
 * Escolhe o armazenamento das fotos pelo ambiente (ADR-0018): com BLOB_READ_WRITE_TOKEN, o Vercel Blob
 * privado; sem ele, a pasta `.data/uploads` do app, que só vale fora da Vercel (local, CI e E2E).
 */
export function fileStorageFromEnv(env: NodeJS.ProcessEnv = process.env, cwd: string = process.cwd()): FileStorage {
  const token = env['BLOB_READ_WRITE_TOKEN'];
  if (token) return new VercelBlobFileStorage(token);
  // A Vercel define VERCEL=1 nos deploys: lá o disco é efêmero e a foto se perderia.
  if (env['VERCEL'] === '1') {
    throw new Error('Defina BLOB_READ_WRITE_TOKEN (store privado do Vercel Blob) para guardar as fotos em produção.');
  }
  return new LocalFileStorage(join(cwd, '.data', 'uploads'));
}
