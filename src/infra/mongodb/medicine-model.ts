import mongoose, { Schema, Types, type Model } from 'mongoose';

export interface MedicineDocument {
  medicineId: string;
  name?: string | null;
  quantity: Types.Decimal128;
  unit: string;
  dose: Types.Decimal128;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  state: 'active' | 'trash';
}

const medicineSchema = new Schema<MedicineDocument>(
  {
    medicineId: { type: String, required: true, unique: true },
    name: { type: String, default: null },
    quantity: { type: Schema.Types.Decimal128, required: true },
    unit: { type: String, required: true, enum: ['viên', 'gói', 'ml', 'tuýp'] },
    dose: { type: Schema.Types.Decimal128, required: true },
    photoUrl: { type: String, default: null },
    photoPublicId: { type: String, default: null },
    state: { type: String, required: true, enum: ['active', 'trash'], default: 'active' },
  },
  { timestamps: true, versionKey: false },
);

export const MedicineModel: Model<MedicineDocument> =
  mongoose.models.Medicine ?? mongoose.model<MedicineDocument>('Medicine', medicineSchema);
