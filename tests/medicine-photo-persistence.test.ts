import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Medicine } from '../src/domain/medicine.js';
import { MedicineModel } from '../src/infra/mongodb/medicine-model.js';
import { MongooseMedicineRepository } from '../src/infra/mongodb/mongoose-medicine-repository.js';

const old = { medicineId: 'med-old', name: 'Legacy', quantity: Types.Decimal128.fromString('10'), dose: Types.Decimal128.fromString('2'), unit: 'viên', state: 'active' };
afterEach(() => vi.restoreAllMocks());
describe('medicine photo persistence compatibility', () => {
  it('maps old documents without image fields to null', async () => {
    const query = { lean: () => ({ exec: async () => old }) };
    vi.spyOn(MedicineModel, 'findOne').mockReturnValue(query as never);
    const medicine = await new MongooseMedicineRepository().findById('med-old');
    expect(medicine?.name).toBe('Legacy'); expect(medicine?.photoUrl).toBeNull(); expect(medicine?.photoPublicId).toBeNull();
  });
  it('preserves internal public ID through read and stock save', async () => {
    const query = { lean: () => ({ exec: async () => ({ ...old, name: null, photoUrl: 'https://example.test/image', photoPublicId: 'private-id' }) }) };
    vi.spyOn(MedicineModel, 'findOne').mockReturnValue(query as never);
    const update = vi.spyOn(MedicineModel, 'updateOne').mockReturnValue({ exec: async () => ({}) } as never);
    const repo = new MongooseMedicineRepository(); const medicine = await repo.findById('med-old');
    if (!medicine) throw new Error('Missing test medicine');
    medicine.confirmTaken(); await repo.save(medicine);
    expect(update).toHaveBeenCalledWith(expect.anything(), { $set: expect.objectContaining({ name: null, photoPublicId: 'private-id', quantity: '8' }) }, expect.anything());
  });
  it('enforces the name-or-photo invariant for domain callers', () => {
    const fields = { id: 'id', quantity: 1, unit: 'viên' as const, dose: 1 };
    expect(() => Medicine.create({ ...fields, name: '  ' })).toThrow();
    expect(Medicine.create({ ...fields, photoUrl: 'https://example.test/image' }).name).toBeNull();
  });
});
