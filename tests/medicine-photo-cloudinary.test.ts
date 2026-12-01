import { afterEach, expect, it, vi } from 'vitest';
import { CloudinaryDoseLogMedia } from '../src/infra/cloudinary/cloudinary-dose-log-media.js';

const upload = vi.hoisted(() => vi.fn());
const destroy = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('cloudinary', () => ({ v2: { config: vi.fn(), uploader: { upload_stream: upload, destroy } } }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
it('preserves the dose-log default folder and supports medicine folder without live upload', async () => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'synthetic'); vi.stubEnv('CLOUDINARY_API_KEY', 'synthetic'); vi.stubEnv('CLOUDINARY_API_SECRET', 'synthetic');
  upload.mockImplementation((_options, callback) => ({ end: () => callback(null, { secure_url: 'https://example.test/image', public_id: 'internal' }) }));
  const media = new CloudinaryDoseLogMedia();
  await media.upload(Buffer.from('test'), 'image/jpeg');
  expect(upload).toHaveBeenLastCalledWith(expect.objectContaining({ folder: 'medicine-reminder/dose-logs', resource_type: 'image', type: 'upload' }), expect.any(Function));
  await media.upload(Buffer.from('test'), 'image/png', 'medicine-reminder/medicines');
  expect(upload).toHaveBeenLastCalledWith(expect.objectContaining({ folder: 'medicine-reminder/medicines' }), expect.any(Function));
});
