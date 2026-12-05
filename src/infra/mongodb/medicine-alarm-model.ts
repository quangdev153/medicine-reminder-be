import mongoose, { Schema, type Model } from 'mongoose';
import type { MedicineAlarmDocument } from '../../usecase/medicine-alarm-repository.js';

const medicineAlarmSchema = new Schema<MedicineAlarmDocument>(
  {
    alarmId: { type: String, required: true, unique: true },
    medicineId: { type: String, required: true },
    time: {
      type: String,
      required: true,
      validate: { validator: (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value), message: 'time must be HH:mm' },
    },
    daysOfWeek: {
      type: [Number],
      required: true,
      validate: {
        validator: (values: number[]) => values.length > 0
          && new Set(values).size === values.length
          && values.every((value) => Number.isInteger(value) && value >= 1 && value <= 7),
        message: 'daysOfWeek must be unique integers 1..7',
      },
    },
    enabled: { type: Boolean, required: true },
    repeatIntervalMinutes: { type: Number, required: true, min: 1, max: 1440 },
    maxRepeats: { type: Number, required: true, min: 1, max: 50 },
  },
  { timestamps: true, versionKey: false },
);

medicineAlarmSchema.index({ medicineId: 1, time: 1 });

export const MedicineAlarmModel: Model<MedicineAlarmDocument> =
  mongoose.models.MedicineAlarm ?? mongoose.model<MedicineAlarmDocument>('MedicineAlarm', medicineAlarmSchema);
