import type { FileStorage, StoredFile } from '../../application/ports/file-storage.ts';

/** Arquivos em memória, com a lista de chaves para o teste conferir o que sobrou. */
export class InMemoryFileStorage implements FileStorage {
  private readonly files = new Map<string, StoredFile>();

  async put(key: string, file: StoredFile): Promise<void> {
    this.files.set(key, file);
  }

  async get(key: string): Promise<StoredFile | null> {
    return this.files.get(key) ?? null;
  }

  async delete(key: string): Promise<void> {
    this.files.delete(key);
  }

  keys(): string[] {
    return [...this.files.keys()];
  }
}
