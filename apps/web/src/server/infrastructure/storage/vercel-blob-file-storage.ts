import type { FileStorage, StoredFile } from '@rotininha/core';
import { del, get, put } from '@vercel/blob';

/**
 * FileStorage no Vercel Blob, num store PRIVADO (ADR-0018): os arquivos só saem pela nossa API, que confere
 * a Família. O token vem de BLOB_READ_WRITE_TOKEN. As chaves já são únicas, então nada de sufixo aleatório.
 */
export class VercelBlobFileStorage implements FileStorage {
  private readonly token: string;

  constructor(token: string) {
    this.token = token;
  }

  async put(key: string, file: StoredFile): Promise<void> {
    await put(key, Buffer.from(file.bytes), {
      access: 'private',
      contentType: file.contentType,
      addRandomSuffix: false,
      token: this.token,
    });
  }

  async get(key: string): Promise<StoredFile | null> {
    const result = await get(key, { access: 'private', token: this.token });
    if (!result || result.statusCode !== 200) return null;
    const bytes = new Uint8Array(await new Response(result.stream).arrayBuffer());
    return { bytes, contentType: result.blob.contentType };
  }

  async delete(key: string): Promise<void> {
    await del(key, { token: this.token });
  }
}
