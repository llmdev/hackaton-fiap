import { DomainError } from './domain-error.ts';

/** Tipos de imagem aceitos em upload (ADR-0018). */
export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp';

/** Maior imagem aceita: 2 MB (ADR-0018). */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Confere uma imagem enviada pelo conteúdo (não pela extensão nem pelo tipo declarado):
 * só JPEG, PNG ou WebP de até 2 MB.
 */
export function detectImageType(bytes: Uint8Array): ImageType {
  if (bytes.length === 0) {
    throw new DomainError('image.empty', 'O arquivo da foto veio vazio. Tente escolher de novo.');
  }
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw new DomainError('image.too-large', 'A foto passa de 2 MB. Escolha uma imagem menor.');
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(bytes, PNG_SIGNATURE)) return 'image/png';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return 'image/webp';
  throw new DomainError('image.unsupported-type', 'Use uma foto em JPEG, PNG ou WebP.');
}

/**
 * Remove os metadados de uma imagem já validada (EXIF, XMP, IPTC, comentários e textos), que podem
 * trazer localização e dados do aparelho (ADR-0018). Os pixels e o perfil de cor ficam como estão.
 */
export function stripImageMetadata(bytes: Uint8Array, type: ImageType): Uint8Array {
  switch (type) {
    case 'image/jpeg':
      return stripJpeg(bytes);
    case 'image/png':
      return stripPng(bytes);
    case 'image/webp':
      return stripWebp(bytes);
  }
}

/** Valida e limpa: o que de fato vai para o armazenamento. */
export function sanitizeImage(bytes: Uint8Array): { readonly bytes: Uint8Array; readonly type: ImageType } {
  const type = detectImageType(bytes);
  return { bytes: stripImageMetadata(bytes, type), type };
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function corrupted(): DomainError {
  return new DomainError('image.corrupted', 'Não conseguimos ler esta foto. Tente outra imagem.');
}

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  return prefix.every((value, index) => bytes[index] === value);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function byteAt(bytes: Uint8Array, index: number): number {
  const value = bytes[index];
  if (value === undefined) throw corrupted();
  return value;
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

// JPEG: segmentos FFxx com tamanho até o início dos dados da imagem (SOS). Saem APP1 (EXIF e XMP),
// APP13 (IPTC) e COM (comentário). O resto, inclusive o perfil de cor (APP2), fica.
const JPEG_DROPPED_MARKERS = new Set([0xe1, 0xed, 0xfe]);
const JPEG_START_OF_SCAN = 0xda;

function stripJpeg(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset < bytes.length) {
    if (byteAt(bytes, offset) !== 0xff) throw corrupted();
    const marker = byteAt(bytes, offset + 1);
    if (marker === 0xff) {
      offset += 1; // byte de preenchimento
      continue;
    }
    if (marker === JPEG_START_OF_SCAN) {
      parts.push(bytes.subarray(offset));
      return concat(parts);
    }
    const length = (byteAt(bytes, offset + 2) << 8) | byteAt(bytes, offset + 3);
    const end = offset + 2 + length;
    if (length < 2 || end > bytes.length) throw corrupted();
    if (!JPEG_DROPPED_MARKERS.has(marker)) parts.push(bytes.subarray(offset, end));
    offset = end;
  }
  throw corrupted();
}

// PNG: blocos tamanho + tipo + dados + CRC. Saem os de metadados e texto.
const PNG_DROPPED_CHUNKS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);

function stripPng(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [bytes.subarray(0, PNG_SIGNATURE.length)];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = PNG_SIGNATURE.length;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw corrupted();
    const length = view.getUint32(offset);
    const type = ascii(bytes, offset + 4, 4);
    const end = offset + 12 + length;
    if (end > bytes.length) throw corrupted();
    if (!PNG_DROPPED_CHUNKS.has(type)) parts.push(bytes.subarray(offset, end));
    offset = end;
    if (type === 'IEND') return concat(parts);
  }
  throw corrupted();
}

// WebP: contêiner RIFF com blocos FourCC + tamanho (little-endian) + dados + byte de alinhamento.
// Saem EXIF e XMP, e o cabeçalho VP8X deixa de anunciá-los.
const WEBP_DROPPED_CHUNKS = new Set(['EXIF', 'XMP ']);
const VP8X_EXIF_FLAG = 0x08;
const VP8X_XMP_FLAG = 0x04;

function stripWebp(bytes: Uint8Array): Uint8Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [];
  let offset = 12;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw corrupted();
    const type = ascii(bytes, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const end = offset + 8 + size + (size % 2);
    if (end > bytes.length) throw corrupted();
    if (type === 'VP8X') {
      const chunk = bytes.slice(offset, end);
      chunk[8] = byteAt(chunk, 8) & ~(VP8X_EXIF_FLAG | VP8X_XMP_FLAG);
      parts.push(chunk);
    } else if (!WEBP_DROPPED_CHUNKS.has(type)) {
      parts.push(bytes.subarray(offset, end));
    }
    offset = end;
  }
  const body = concat(parts);
  const header = bytes.slice(0, 12);
  new DataView(header.buffer).setUint32(4, body.length + 4, true);
  return concat([header, body]);
}
