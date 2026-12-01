import type { MedicineNameExtractor } from './medicine-name-extractor.js';

export interface ExtractMedicineNameInput {
  buffer: Buffer;
  mimeType: string;
}

export interface ExtractMedicineNameResult {
  suggestedName: string | null;
}

export class ExtractMedicineNameUseCase {
  constructor(private readonly extractor: MedicineNameExtractor) {}

  async execute(input: ExtractMedicineNameInput): Promise<ExtractMedicineNameResult> {
    try {
      const extracted = await this.extractor.extract(input.buffer, input.mimeType);
      const name = extracted?.trim() ?? '';
      return { suggestedName: name.length > 0 && name.length <= 120 ? name : null };
    } catch {
      console.warn('Medicine name extraction unavailable');
      return { suggestedName: null };
    }
  }
}
