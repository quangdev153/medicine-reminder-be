import multer, { type FileFilterCallback } from 'multer';
import type { Request } from 'express';
import { DomainError } from '../../domain/domain-error.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function hasJpegStructure(buffer: Buffer): boolean {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return false;
  let offset = 2;
  let hasFrame = false;
  let hasScan = false;

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return false;
    while (buffer[offset] === 0xff) offset += 1;
    const marker = buffer[offset];
    offset += 1;
    if (marker === undefined) return false;
    if (marker === 0xd9) return hasFrame && hasScan && offset === buffer.length;
    if (marker === 0xda) {
      if (!hasFrame || offset + 2 > buffer.length) return false;
      const scanLength = buffer.readUInt16BE(offset);
      if (scanLength < 2 || offset + scanLength > buffer.length) return false;
      hasScan = true;
      offset += scanLength;
      let foundMarker = false;
      while (offset < buffer.length) {
        if (buffer[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        let markerOffset = offset + 1;
        while (buffer[markerOffset] === 0xff) markerOffset += 1;
        const scanMarker = buffer[markerOffset];
        if (scanMarker === undefined) return false;
        if (scanMarker === 0x00 || scanMarker >= 0xd0 && scanMarker <= 0xd7) {
          offset = markerOffset + 1;
          continue;
        }
        offset = markerOffset - 1;
        foundMarker = true;
        break;
      }
      if (!foundMarker) return false;
      continue;
    }
    if (marker === 0xd8 || marker === 0x00) return false;
    if (marker >= 0xd0 && marker <= 0xd7 || marker === 0x01) continue;
    if (offset + 2 > buffer.length) return false;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return false;

    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (segmentLength < 8 || buffer[offset + 2] === 0 || buffer.readUInt16BE(offset + 3) === 0
        || buffer.readUInt16BE(offset + 5) === 0 || buffer[offset + 7] === 0) return false;
      hasFrame = true;
    }

    offset += segmentLength;
  }
  return false;
}

function hasPngStructure(buffer: Buffer): boolean {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(signature)) return false;
  let offset = 8;
  let hasHeader = false;
  let hasImageData = false;

  while (offset + 12 <= buffer.length) {
    const chunkLength = buffer.readUInt32BE(offset);
    const chunkType = buffer.toString('ascii', offset + 4, offset + 8);
    const chunkEnd = offset + 12 + chunkLength;
    if (chunkEnd > buffer.length) return false;
    if (!hasHeader && (chunkType !== 'IHDR' || chunkLength !== 13)) return false;
    if (chunkType === 'IHDR') {
      if (hasHeader || chunkLength !== 13 || buffer.readUInt32BE(offset + 8) === 0
        || buffer.readUInt32BE(offset + 12) === 0) return false;
      hasHeader = true;
    } else if (chunkType === 'IDAT') {
      if (!hasHeader) return false;
      hasImageData ||= chunkLength > 0;
    } else if (chunkType === 'IEND') {
      return hasHeader && hasImageData && chunkLength === 0 && chunkEnd === buffer.length;
    }
    offset = chunkEnd;
  }
  return false;
}

function hasWebpStructure(buffer: Buffer): boolean {
  if (buffer.length < 20 || buffer.toString('ascii', 0, 4) !== 'RIFF'
    || buffer.toString('ascii', 8, 12) !== 'WEBP' || buffer.readUInt32LE(4) + 8 !== buffer.length) return false;
  let offset = 12;
  let hasImageChunk = false;
  while (offset + 8 <= buffer.length) {
    const type = buffer.toString('ascii', offset, offset + 4);
    const chunkLength = buffer.readUInt32LE(offset + 4);
    const chunkEnd = offset + 8 + chunkLength + (chunkLength % 2);
    if (chunkEnd > buffer.length) return false;
    const dataOffset = offset + 8;
    if (type === 'VP8 ' && chunkLength >= 10) {
      hasImageChunk = buffer[dataOffset + 3] === 0x9d
        && buffer[dataOffset + 4] === 0x01 && buffer[dataOffset + 5] === 0x2a;
    } else if (type === 'VP8L' && chunkLength >= 5) {
      hasImageChunk = buffer[dataOffset] === 0x2f;
    } else if (type === 'VP8X' && chunkLength >= 10) {
      hasImageChunk = true;
    }
    offset = chunkEnd;
  }
  return hasImageChunk && offset === buffer.length;
}

function hasValidImageStructure(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') return hasJpegStructure(buffer);
  if (mimeType === 'image/png') return hasPngStructure(buffer);
  if (mimeType === 'image/webp') return hasWebpStructure(buffer);
  return false;
}

function fileFilter(_request: Request, file: Express.Multer.File, callback: FileFilterCallback): void {
  if (!SUPPORTED_MIME_TYPES.has(file.mimetype)) { callback(new DomainError('invalid image')); return; }
  callback(null, true);
}

export const imageUpload = multer({
  storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_request, file, callback) => callback(null, SUPPORTED_MIME_TYPES.has(file.mimetype)),
});

function createImageUpload(required: boolean) {
  const single = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE, files: 1 }, fileFilter }).single('photo');
  return (request: Request, response: Parameters<import('express').RequestHandler>[1], next: Parameters<import('express').RequestHandler>[2]): void => {
    single(request, response, (error?: unknown) => {
      if (error) { next(error); return; }
      try {
        validateImage(request.file, required);
        next();
      } catch (validationError) { next(validationError); }
    });
  };
}

export const requireImage = createImageUpload(true);
export const optionalImage = createImageUpload(false);

export function validateImage(file: Express.Multer.File | undefined, required = true): void {
  if (!file && !required) return;
  if (!file || !SUPPORTED_MIME_TYPES.has(file.mimetype) || !hasValidImageStructure(file.buffer, file.mimetype)) throw new DomainError('invalid image');
}
