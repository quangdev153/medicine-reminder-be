import type { MedicineAlarm } from '../domain/medicine-alarm.js';

export interface MedicineAlarmDocument {
  alarmId: string;
  medicineId: string;
  time: string;
  daysOfWeek: number[];
  enabled: boolean;
  repeatIntervalMinutes: number;
  maxRepeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMedicineAlarmInput {
  id: string;
  medicineId: string;
  time: string;
  daysOfWeek: readonly number[];
  enabled: boolean;
  repeatIntervalMinutes: number;
  maxRepeats: number;
}

export interface MedicineAlarmRepository {
  create(input: CreateMedicineAlarmInput): Promise<MedicineAlarmDocument>;
  findById(alarmId: string): Promise<MedicineAlarmDocument | null>;
  findByMedicineId(medicineId: string): Promise<MedicineAlarmDocument[]>;
  listAll(): Promise<MedicineAlarmDocument[]>;
  save(alarm: MedicineAlarm): Promise<MedicineAlarmDocument>;
  delete(alarmId: string): Promise<boolean>;
}
