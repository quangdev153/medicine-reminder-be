import type { ClientSession } from 'mongoose';
import { Medicine } from '../../domain/medicine.js';
import type { MedicineRepository } from '../../usecase/medicine-repository.js';
import type { MedicineUnit } from '../../domain/medicine-unit.js';
import { MedicineModel, type MedicineDocument } from './medicine-model.js';
import {
  currentMongoTransactionContext,
  type MongoTransactionContext,
} from './mongoose-connection.js';

function toMedicine(document: MedicineDocument): Medicine {
  return Medicine.create({
    id: document.medicineId,
    name: document.name ?? null,
    quantity: Number(document.quantity),
    unit: document.unit as MedicineUnit,
    dose: Number(document.dose),
    photoUrl: document.photoUrl ?? null,
    photoPublicId: document.photoPublicId ?? null,
    state: document.state,
  });
}

function sessionFrom(context?: MongoTransactionContext): ClientSession | undefined {
  return (context ?? currentMongoTransactionContext())?.session;
}

export class MongooseMedicineRepository implements MedicineRepository {
  async findById(id: string, context?: MongoTransactionContext): Promise<Medicine | null> {
    const query = MedicineModel.findOne({ medicineId: id });
    const session = sessionFrom(context);
    if (session) query.session(session);
    const document = await query.lean<MedicineDocument>().exec();
    return document ? toMedicine(document) : null;
  }

  async findActive(): Promise<Medicine[]> {
    const documents = await MedicineModel.find({ state: 'active' }).lean<MedicineDocument[]>().exec();
    return documents.map(toMedicine);
  }

  async findTrash(): Promise<Medicine[]> {
    const documents = await MedicineModel.find({ state: 'trash' }).lean<MedicineDocument[]>().exec();
    return documents.map(toMedicine);
  }

  async save(medicine: Medicine, context?: MongoTransactionContext): Promise<void> {
    await MedicineModel.updateOne(
      { medicineId: medicine.id },
      {
        $set: {
          medicineId: medicine.id,
          name: medicine.name,
          quantity: medicine.quantity.toString(),
          unit: medicine.unit,
          dose: medicine.dose.toString(),
          photoUrl: medicine.photoUrl,
          photoPublicId: medicine.photoPublicId,
          state: medicine.state,
        },
      },
      { upsert: true, session: sessionFrom(context) },
    ).exec();
  }
}
