import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Medicine } from '../src/domain/medicine.js';
import { CreateMedicineUseCase } from '../src/usecase/create-medicine.js';
import { ExtractMedicineNameUseCase } from '../src/usecase/extract-medicine-name.js';
import { GeminiMedicineNameExtractor } from '../src/infra/ai/gemini-medicine-name-extractor.js';
import { MedicineController, type MedicineControllerDependencies } from '../src/interface/http/medicine-controller.js';
import { createMedicineRoutes } from '../src/interface/http/medicine-routes.js';
import { createApp } from '../src/shared/app.js';
import type { MedicineRepository } from '../src/usecase/medicine-repository.js';

const generate = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({ GoogleGenAI: class { models = { generateContent: generate }; } }));
const photo = Buffer.from([
  0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 1, 0, 1, 1, 0x11, 0, 0,
  0xff, 0xda, 0, 8, 1, 1, 0, 0, 0x3f, 0, 0x11, 0x22, 0xff, 0xd9,
]);
const input = { name: 'Medication', quantity: 10, unit: 'viên' as const, dose: 2 };

function setup() {
  const records: Medicine[] = [];
  const repository: MedicineRepository = {
    findById: vi.fn(async (id) => records.find((m) => m.id === id) ?? null),
    findActive: vi.fn(async () => records), findTrash: vi.fn(async () => []),
    save: vi.fn(async (m) => { records.push(m); }),
  };
  const media = { upload: vi.fn(async () => ({ secureUrl: 'https://example.test/medicine.jpg', publicId: 'internal-id' })), delete: vi.fn(async () => undefined) };
  const create = new CreateMedicineUseCase(repository, media);
  const extract = new ExtractMedicineNameUseCase(new GeminiMedicineNameExtractor());
  const controller = new MedicineController({ createMedicine: create, extractMedicineName: extract,
    listActiveMedicines: { execute: () => repository.findActive() },
  } as MedicineControllerDependencies);
  const router = express.Router(); router.use(createMedicineRoutes(controller));
  vi.stubEnv('API_KEY', 'synthetic-test-key');
  return { app: createApp(router), repository, media, create, records };
}

async function serve(app: express.Express, run: (url: string) => Promise<void>) {
  const server = app.listen(0);
  try {
    const address = server.address(); if (!address || typeof address === 'string') throw new Error('No port');
    await run(`http://127.0.0.1:${address.port}`);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
}
function form(name?: string, image = true) {
  const data = new FormData(); if (name !== undefined) data.set('name', name);
  data.set('quantity', '10'); data.set('unit', 'viên'); data.set('dose', '2');
  if (image) data.set('photo', new Blob([photo], { type: 'image/jpeg' }), 'photo.jpg');
  return data;
}
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); generate.mockReset(); });

describe('medicine photo routes', () => {
  it.each(['json', 'form'])('creates name-only medicine with %s', async (mode) => {
    const h = setup(); await serve(h.app, async (url) => {
      const response = await fetch(`${url}/api/medicines`, { method: 'POST',
        headers: { 'x-api-key': 'synthetic-test-key', ...(mode === 'json' ? { 'content-type': 'application/json' } : {}) },
        body: mode === 'json' ? JSON.stringify(input) : form(input.name, false) });
      expect(response.status).toBe(201); expect(await response.json()).toMatchObject({ name: input.name, photoUrl: null });
      expect(h.media.upload).not.toHaveBeenCalled();
    });
  });
  it.each([undefined, 'Medication', '   '])('creates medicine with photo and name=%s', async (name) => {
    const h = setup(); await serve(h.app, async (url) => {
      const response = await fetch(`${url}/api/medicines`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form(name) });
      expect(response.status).toBe(201); const body = await response.json();
      expect(body.photoUrl).toBe('https://example.test/medicine.jpg'); expect(body).not.toHaveProperty('photoPublicId');
      expect(h.media.upload).toHaveBeenCalledWith(photo, 'image/jpeg', 'medicine-reminder/medicines');
      const list = await fetch(`${url}/api/medicines`, { headers: { 'x-api-key': 'synthetic-test-key' } });
      expect((await list.json())[0]).toEqual(body);
    });
  });
  it('rejects neither name nor photo and cleans up on persistence failure', async () => {
    const h = setup(); await serve(h.app, async (url) => {
      const bad = await fetch(`${url}/api/medicines`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form(undefined, false) });
      expect(bad.status).toBe(400); expect(h.media.upload).not.toHaveBeenCalled();
      vi.mocked(h.repository.save).mockRejectedValueOnce(new Error('private detail'));
      const failed = await fetch(`${url}/api/medicines`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form() });
      expect(failed.status).toBe(500); expect(h.media.delete).toHaveBeenCalledWith('internal-id');
      expect(Object.keys(await failed.json()).sort()).toEqual(['error_code','message','request_id','timestamp']);
    });
  });
  it.each(['/api/medicines', '/api/medicines/extract-name'])('rejects oversized and invalid image data for %s', async (path) => {
    const h = setup(); await serve(h.app, async (url) => {
      for (const file of [new Blob(['fake'], { type: 'image/jpeg' }), new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' }), new Blob(['GIF89a'], { type: 'image/gif' })]) {
        const data = form(input.name, false); data.set('photo', file, 'image');
        const response = await fetch(url + path, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: data });
        expect(response.status).toBe(400);
        expect(Object.keys(await response.json()).sort()).toEqual(['error_code','message','request_id','timestamp']);
      }
      expect(h.media.upload).not.toHaveBeenCalled(); expect(generate).not.toHaveBeenCalled();
    });
  });
  it.each(['/api/medicines', '/api/medicines/extract-name'])('authenticates before upload for %s', async (path) => {
    const h = setup(); await serve(h.app, async (url) => {
      const response = await fetch(url + path, { method: 'POST', body: form() });
      expect(response.status).toBe(401); expect(h.media.upload).not.toHaveBeenCalled(); expect(generate).not.toHaveBeenCalled();
    });
  });
});

describe('medicine extraction', () => {
  it.each(['Paracetamol 500mg', null])('returns suggested name %s', async (name) => {
    vi.stubEnv('GEMINI_API_KEY', 'synthetic'); generate.mockResolvedValue({ text: JSON.stringify({ name }) });
    const h = setup(); await serve(h.app, async (url) => {
      const response = await fetch(`${url}/api/medicines/extract-name`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form() });
      expect(response.status).toBe(200); expect(await response.json()).toEqual({ suggestedName: name });
      expect(h.media.upload).not.toHaveBeenCalled(); expect(h.repository.save).not.toHaveBeenCalled();
    });
  });
  it('rejects missing image and falls back on provider failure', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'synthetic'); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    generate.mockRejectedValue(new Error('do not log provider secrets'));
    const h = setup(); await serve(h.app, async (url) => {
      const missing = await fetch(`${url}/api/medicines/extract-name`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form(undefined, false) });
      expect(missing.status).toBe(400);
      const response = await fetch(`${url}/api/medicines/extract-name`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form() });
      expect(response.status).toBe(200); expect(await response.json()).toEqual({ suggestedName: null });
    });
  });
  it('returns HTTP 200 on extraction timeout', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'synthetic'); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    generate.mockRejectedValue(Object.assign(new Error('timeout'), { name: 'AbortError' }));
    const h = setup(); await serve(h.app, async (url) => {
      const response = await fetch(`${url}/api/medicines/extract-name`, { method: 'POST', headers: { 'x-api-key': 'synthetic-test-key' }, body: form() });
      expect(response.status).toBe(200); expect(await response.json()).toEqual({ suggestedName: null });
    });
  });

  it('bounds timeout to seven seconds and returns null', async () => {
    vi.useFakeTimers(); vi.stubEnv('GEMINI_API_KEY', 'synthetic'); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    generate.mockReturnValue(new Promise(() => undefined));
    const result = new GeminiMedicineNameExtractor().extract(photo, 'image/jpeg');
    await vi.advanceTimersByTimeAsync(7000); expect(await result).toBeNull(); expect(vi.getTimerCount()).toBe(0);
  });
  it.each(['{broken', 'null', '{"name":123}'])('rejects invalid provider JSON %s safely', async (text) => {
    vi.stubEnv('GEMINI_API_KEY', 'synthetic'); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    generate.mockResolvedValue({ text }); expect(await new GeminiMedicineNameExtractor().extract(photo, 'image/jpeg')).toBeNull();
  });
  it('trims, caps names and handles missing configuration', async () => {
    const useCase = new ExtractMedicineNameUseCase({ extract: vi.fn().mockResolvedValue('  Medication  ') });
    expect(await useCase.execute({ buffer: photo, mimeType: 'image/jpeg' })).toEqual({ suggestedName: 'Medication' });
    const long = new ExtractMedicineNameUseCase({ extract: vi.fn().mockResolvedValue('x'.repeat(121)) });
    expect(await long.execute({ buffer: photo, mimeType: 'image/jpeg' })).toEqual({ suggestedName: null });
    vi.stubEnv('GEMINI_API_KEY', ''); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await new GeminiMedicineNameExtractor().extract(photo, 'image/jpeg')).toBeNull(); expect(generate).not.toHaveBeenCalled();
  });
});
