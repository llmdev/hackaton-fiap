/** Arquivo guardado: os bytes e o tipo, para servir de volta com o cabeçalho certo. */
export interface StoredFile {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

/**
 * Armazenamento privado de arquivos (ADR-0018). Em produção é o Vercel Blob num store privado;
 * nada aqui gera URL pública: quem lê passa pela API, que confere a Família.
 */
export interface FileStorage {
  put(key: string, file: StoredFile): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
  /** Apaga o arquivo. Não falha se ele já não existe, para a exclusão poder ser repetida. */
  delete(key: string): Promise<void>;
}
