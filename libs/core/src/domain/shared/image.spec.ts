import { detectImageType, MAX_IMAGE_BYTES, sanitizeImage, stripImageMetadata } from './image.ts';

const text = (value: string) => Array.from(value, (char) => char.charCodeAt(0));
const bytes = (...values: number[]) => new Uint8Array(values);
const has = (haystack: Uint8Array, needle: string) => Buffer.from(haystack).includes(Buffer.from(needle));

function jpegSegment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
}

function jpeg(...segments: number[][]): Uint8Array {
  // SOI, segmentos, SOS com os dados da imagem e EOI.
  return bytes(0xff, 0xd8, ...segments.flat(), 0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9);
}

function pngChunk(type: string, payload: number[]): number[] {
  const length = payload.length;
  return [(length >>> 24) & 0xff, (length >>> 16) & 0xff, (length >>> 8) & 0xff, length & 0xff, ...text(type), ...payload, 0, 0, 0, 0];
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function png(...chunks: number[][]): Uint8Array {
  return bytes(...PNG_SIGNATURE, ...chunks.flat());
}

function webpChunk(type: string, payload: number[]): number[] {
  const size = payload.length;
  return [...text(type), size & 0xff, (size >> 8) & 0xff, 0, 0, ...payload, ...(size % 2 ? [0] : [])];
}

function webp(...chunks: number[][]): Uint8Array {
  const body = chunks.flat();
  const size = body.length + 4;
  return bytes(...text('RIFF'), size & 0xff, (size >> 8) & 0xff, 0, 0, ...text('WEBP'), ...body);
}

describe('imagem enviada', () => {
  it('reconhece JPEG, PNG e WebP pelo conteúdo', () => {
    expect(detectImageType(jpeg())).toBe('image/jpeg');
    expect(detectImageType(png(pngChunk('IEND', [])))).toBe('image/png');
    expect(detectImageType(webp(webpChunk('VP8 ', [1, 2])))).toBe('image/webp');
  });

  it('recusa outro tipo, arquivo vazio e imagem acima de 2 MB', () => {
    expect(() => detectImageType(bytes(...text('GIF89a')))).toThrow(expect.objectContaining({ code: 'image.unsupported-type' }));
    expect(() => detectImageType(bytes())).toThrow(expect.objectContaining({ code: 'image.empty' }));
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set([0xff, 0xd8, 0xff]);
    expect(() => detectImageType(big)).toThrow(expect.objectContaining({ code: 'image.too-large' }));
  });

  it('tira EXIF, IPTC e comentário do JPEG e mantém o perfil de cor e os pixels', () => {
    const original = jpeg(
      jpegSegment(0xe0, text('JFIF')),
      jpegSegment(0xe1, text('Exif-GPS-local')),
      jpegSegment(0xe2, text('ICC')),
      jpegSegment(0xed, text('IPTC')),
      jpegSegment(0xfe, text('comentario')),
    );
    const clean = stripImageMetadata(original, 'image/jpeg');
    expect(has(clean, 'Exif-GPS-local')).toBe(false);
    expect(has(clean, 'IPTC')).toBe(false);
    expect(has(clean, 'comentario')).toBe(false);
    expect(has(clean, 'JFIF')).toBe(true);
    expect(has(clean, 'ICC')).toBe(true);
    expect(Array.from(clean.slice(-8))).toEqual(Array.from(original.slice(-8)));
  });

  it('ignora bytes de preenchimento entre segmentos do JPEG', () => {
    const original = bytes(0xff, 0xd8, 0xff, ...jpegSegment(0xe1, text('Exif')), 0xff, 0xda, 0x01, 0xff, 0xd9);
    expect(has(stripImageMetadata(original, 'image/jpeg'), 'Exif')).toBe(false);
  });

  it('tira eXIf e textos do PNG', () => {
    const original = png(
      pngChunk('IHDR', [0, 0, 0, 1]),
      pngChunk('eXIf', text('gps')),
      pngChunk('tEXt', text('Author')),
      pngChunk('IDAT', [9, 9]),
      pngChunk('IEND', []),
    );
    const clean = stripImageMetadata(original, 'image/png');
    expect(has(clean, 'gps')).toBe(false);
    expect(has(clean, 'Author')).toBe(false);
    expect(has(clean, 'IHDR')).toBe(true);
    expect(has(clean, 'IDAT')).toBe(true);
    expect(has(clean, 'IEND')).toBe(true);
  });

  it('tira EXIF e XMP do WebP, desliga os avisos no VP8X e corrige o tamanho do RIFF', () => {
    const original = webp(
      webpChunk('VP8X', [VP8X_FLAGS, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      webpChunk('VP8 ', [1, 2, 3]),
      webpChunk('EXIF', text('gps')),
      webpChunk('XMP ', text('xmp')),
    );
    const clean = stripImageMetadata(original, 'image/webp');
    expect(has(clean, 'gps')).toBe(false);
    expect(has(clean, 'xmp')).toBe(false);
    expect(clean[20]).toBe(VP8X_FLAGS & ~0x0c);
    const riffSize = new DataView(clean.buffer).getUint32(4, true);
    expect(riffSize).toBe(clean.length - 8);
  });

  it('recusa imagem cortada ou malformada', () => {
    const corrupted = expect.objectContaining({ code: 'image.corrupted' });
    expect(() => stripImageMetadata(bytes(0xff, 0xd8, 0x00), 'image/jpeg')).toThrow(corrupted);
    expect(() => stripImageMetadata(bytes(0xff, 0xd8, 0xff, 0xe1, 0x00, 0x20), 'image/jpeg')).toThrow(corrupted);
    expect(() => stripImageMetadata(bytes(0xff, 0xd8), 'image/jpeg')).toThrow(corrupted);
    expect(() => stripImageMetadata(bytes(0xff, 0xd8, 0xff), 'image/jpeg')).toThrow(corrupted);
    expect(() => stripImageMetadata(png(pngChunk('IHDR', [1]).slice(0, 10)), 'image/png')).toThrow(corrupted);
    expect(() => stripImageMetadata(png(pngChunk('IHDR', [1])), 'image/png')).toThrow(corrupted);
    expect(() => stripImageMetadata(png([0, 0, 0, 1]), 'image/png')).toThrow(corrupted);
    expect(() => stripImageMetadata(webp(webpChunk('VP8 ', [1, 2])).slice(0, 18), 'image/webp')).toThrow(corrupted);
    expect(() => stripImageMetadata(webp([1, 2, 3]), 'image/webp')).toThrow(corrupted);
  });

  it('sanitizeImage valida e limpa de uma vez', () => {
    const result = sanitizeImage(jpeg(jpegSegment(0xe1, text('Exif'))));
    expect(result.type).toBe('image/jpeg');
    expect(has(result.bytes, 'Exif')).toBe(false);
  });
});

const VP8X_FLAGS = 0x3c;
