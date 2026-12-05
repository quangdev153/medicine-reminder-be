export interface DoseLogAlarmReference {
  alarmId: string;
  medicineId: string;
}

export interface DoseLogAlarmReader {
  findById(alarmId: string): Promise<DoseLogAlarmReference | null>;
}
