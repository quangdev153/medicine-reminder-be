import type { Express } from 'express';
import { describe, expect, it } from 'vitest';
import { validateDoseLogUpload } from '../../../src/interface/http/dose-log-upload.js';

function uploadFile(mimetype: string, buffer: Buffer): Express.Multer.File {
  return {
    fieldname: 'photo', originalname: 'photo', encoding: '7bit', mimetype,
    size: buffer.length, buffer, destination: '', filename: '', path: '', stream: null as never,
  };
}

describe('dose-log image signature validation', () => {
  it.each([
    ['image/jpeg', Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x11, 0x00, 0x00,
      0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x11, 0x22, 0xff, 0xd9,
    ])],
    ['image/png', Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from([0, 0, 0, 13]), Buffer.from('IHDR'),
      Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]), Buffer.alloc(4),
      Buffer.from([0, 0, 0, 1]), Buffer.from('IDAT'), Buffer.from([0]), Buffer.alloc(4),
      Buffer.from([0, 0, 0, 0]), Buffer.from('IEND'), Buffer.alloc(4),
    ])],
    ['image/webp', (() => { const buffer = Buffer.alloc(30); buffer.write('RIFF', 0); buffer.writeUInt32LE(22, 4); buffer.write('WEBP', 8); buffer.write('VP8 ', 12); buffer.writeUInt32LE(10, 16); buffer[23] = 0x9d; buffer[24] = 0x01; buffer[25] = 0x2a; return buffer; })()],
  ])('accepts the supported %s signature', (mime, buffer) => {
    expect(() => validateDoseLogUpload(uploadFile(mime, buffer))).not.toThrow();
  });

  it('rejects unsupported MIME, mismatched signatures, truncated containers, and missing files', () => {
    expect(() => validateDoseLogUpload(uploadFile('image/gif', Buffer.from('GIF89a')))).toThrow();
    expect(() => validateDoseLogUpload(uploadFile('image/jpeg', Buffer.from([0xff, 0xd8, 0xff])))).toThrow();
    expect(() => validateDoseLogUpload(uploadFile('image/jpeg', Buffer.from([0xff, 0xd8, 0xff, 0xd9])))).toThrow();
    expect(() => validateDoseLogUpload(uploadFile('image/png', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))).toThrow();
    expect(() => validateDoseLogUpload(uploadFile('image/webp', Buffer.from('RIFF0000WEBP')))).toThrow();
    expect(() => validateDoseLogUpload(undefined)).toThrow();
  });
});
