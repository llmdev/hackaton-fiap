// @vitest-environment node
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileStorageFromEnv } from './file-storage-from-env.ts';
import { LocalFileStorage } from './local-file-storage.ts';
import { VercelBlobFileStorage } from './vercel-blob-file-storage.ts';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'rotininha-files-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('FileStorage local', () => {
  it('grava, lê com o tipo e apaga; apagar de novo não falha', async () => {
    const storage = new LocalFileStorage(root);
    await storage.put('families/f/children/c/1', { bytes: new Uint8Array([1, 2, 3]), contentType: 'image/png' });

    expect(await storage.get('families/f/children/c/1')).toEqual({ bytes: new Uint8Array([1, 2, 3]), contentType: 'image/png' });
    await storage.delete('families/f/children/c/1');
    await storage.delete('families/f/children/c/1');
    expect(await storage.get('families/f/children/c/1')).toBeNull();
  });

  it('recusa chave que sai da pasta', async () => {
    const storage = new LocalFileStorage(root);
    await expect(storage.get('../fora')).rejects.toThrow('Chave de arquivo inválida');
  });
});

describe('escolha do FileStorage pelo ambiente', () => {
  it('usa o Vercel Blob com token, o disco sem token e exige token na Vercel', () => {
    expect(fileStorageFromEnv({ BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_x' } as NodeJS.ProcessEnv, root)).toBeInstanceOf(VercelBlobFileStorage);
    expect(fileStorageFromEnv({} as NodeJS.ProcessEnv, root)).toBeInstanceOf(LocalFileStorage);
    expect(() => fileStorageFromEnv({ VERCEL: '1' } as NodeJS.ProcessEnv, root)).toThrow('BLOB_READ_WRITE_TOKEN');
  });
});
