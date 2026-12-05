import type { Types } from 'mongoose';

export interface DoseLogDocument {
  medicineId: string;
  alarmOccurrenceId?: string;
  alarmId?: string | null;
  takenAt: Date;
  pillsTaken: number;
  photoUrl: string;
  cloudinaryPublicId: string;
  createdAt: Date;
  updatedAt: Date;
  _id: Types.ObjectId;
}

export interface CreateDoseLogInput {
  medicineId: string;
  alarmOccurrenceId: string;
  alarmId?: string | null;
  takenAt: Date;
  pillsTaken: number;
  photoUrl: string;
  cloudinaryPublicId: string;
}

export interface DailyDoseSummary {
  medicineId: string;
  takenCount: number;
  totalPillsTaken: number;
}

export interface DoseLogRepository {
  findByAlarmOccurrenceId(alarmOccurrenceId: string): Promise<DoseLogDocument | null>;
  create(input: CreateDoseLogInput): Promise<DoseLogDocument>;
  listAll(): Promise<DoseLogDocument[]>;
  listByMedicineId(medicineId: string): Promise<DoseLogDocument[]>;
  summarizeByDate(date: string, timeZone: string): Promise<DailyDoseSummary[]>;
}
