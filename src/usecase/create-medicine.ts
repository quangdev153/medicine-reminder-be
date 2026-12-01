import { randomUUID } from 'node:crypto';
import { Medicine } from '../domain/medicine.js';
import type { MedicineUnit } from '../domain/medicine-unit.js';
import type { DoseLogMedia } from './dose-log-media.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface CreateMedicineInput {
  name?: string | null;
  quantity: number;
  unit: MedicineUnit;
  dose: number;
  photo?: { buffer: Buffer; mimeType: string };
}

const MEDICINE_PHOTO_FOLDER = 'medicine-reminder/medicines';

export class CreateMedicineUseCase {
  constructor(private readonly medicines: MedicineRepository, private readonly media?: DoseLogMedia) {}

  /** @ears .sdd/features/medicine-inventory/SPEC.md#REQ-001 */
  async execute(input: CreateMedicineInput): Promise<Medicine> {
    if (input.photo && !this.media) throw new Error('Medicine image storage unavailable');
    const uploaded = input.photo && this.media
      ? await this.media.upload(input.photo.buffer, input.photo.mimeType, MEDICINE_PHOTO_FOLDER)
      : null;
    try {
      const medicine = Medicine.create({
        id: randomUUID(),
        ...input,
        name: input.name ?? null,
        photoUrl: uploaded?.secureUrl ?? null,
        photoPublicId: uploaded?.publicId ?? null,
      });
      await this.medicines.save(medicine);
      return medicine;
    } catch (error) {
      if (uploaded && this.media) await this.media.delete(uploaded.publicId).catch(() => undefined);
      throw error;
    }
  }
}
