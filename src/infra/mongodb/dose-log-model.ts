import mongoose, { Schema, type Model } from 'mongoose';
import type { DoseLogDocument } from '../../usecase/dose-log-repository.js';

const doseLogSchema = new Schema<DoseLogDocument>(
  {
    medicineId: { type: String, required: true },
    alarmOccurrenceId: { type: String, required: true, unique: true },
    alarmId: { type: String, default: null },
    takenAt: { type: Date, required: true },
    pillsTaken: { type: Number, required: true },
    photoUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

doseLogSchema.index({ medicineId: 1, takenAt: -1 });

doseLogSchema.index({ takenAt: -1 });

export const DoseLogModel: Model<DoseLogDocument> =
  mongoose.models.DoseLog ?? mongoose.model<DoseLogDocument>('DoseLog', doseLogSchema);
