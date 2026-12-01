export interface MedicineNameExtractor {
  extract(buffer: Buffer, mimeType: string): Promise<string | null>;
}
