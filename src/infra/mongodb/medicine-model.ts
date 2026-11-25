import mongoose, { Schema, Types, type Model } from 'mongoose';

export interface MedicineDocument {
  medicineId: string;
  name: string;
  quantity: Types.Decimal128;
  unit: string;
  dose: Types.Decimal128;
  state: 'active' | 'trash';
}

const medicineSchema = new Schema<MedicineDocument>(
  {
    medicineId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    quantity: { type: Schema.Types.Decimal128, required: true },
    unit: { type: String, required: true, enum: ['viên', 'gói', 'ml', 'tuýp'] },
    dose: { type: Schema.Types.Decimal128, required: true },
    state: { type: String, required: true, enum: ['active', 'trash'], default: 'active' },
  },
  { timestamps: true, versionKey: false },
);

export const MedicineModel: Model<MedicineDocument> =
  mongoose.models.Medicine ?? mongoose.model<MedicineDocument>('Medicine', medicineSchema);
