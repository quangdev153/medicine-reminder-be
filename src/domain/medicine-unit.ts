export const MEDICINE_UNITS = ['viên', 'gói', 'ml', 'tuýp'] as const;

export type MedicineUnit = (typeof MEDICINE_UNITS)[number];

export function isMedicineUnit(value: string): value is MedicineUnit {
  return (MEDICINE_UNITS as readonly string[]).includes(value);
}
