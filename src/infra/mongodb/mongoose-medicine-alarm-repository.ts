import { MedicineAlarm } from '../../domain/medicine-alarm.js';
import type {
  CreateMedicineAlarmInput,
  MedicineAlarmDocument,
  MedicineAlarmRepository,
} from '../../usecase/medicine-alarm-repository.js';
import { MedicineAlarmModel } from './medicine-alarm-model.js';

export class MongooseMedicineAlarmRepository implements MedicineAlarmRepository {
  async create(input: CreateMedicineAlarmInput): Promise<MedicineAlarmDocument> {
    const document = await MedicineAlarmModel.create({
      alarmId: input.id,
      medicineId: input.medicineId,
      time: input.time,
      daysOfWeek: [...input.daysOfWeek],
      enabled: input.enabled,
      repeatIntervalMinutes: input.repeatIntervalMinutes,
      maxRepeats: input.maxRepeats,
    });
    return document.toObject() as MedicineAlarmDocument;
  }

  async findById(alarmId: string): Promise<MedicineAlarmDocument | null> {
    return MedicineAlarmModel.findOne({ alarmId }).lean<MedicineAlarmDocument>().exec();
  }

  async findByMedicineId(medicineId: string): Promise<MedicineAlarmDocument[]> {
    return MedicineAlarmModel.find({ medicineId })
      .sort({ time: 1 })
      .lean<MedicineAlarmDocument[]>()
      .exec();
  }

  async listAll(): Promise<MedicineAlarmDocument[]> {
    return MedicineAlarmModel.find({})
      .sort({ medicineId: 1, time: 1 })
      .lean<MedicineAlarmDocument[]>()
      .exec();
  }

  async save(alarm: MedicineAlarm): Promise<MedicineAlarmDocument> {
    const document = await MedicineAlarmModel.findOneAndUpdate(
      { alarmId: alarm.id },
      {
        $set: {
          medicineId: alarm.medicineId,
          time: alarm.time,
          daysOfWeek: [...alarm.daysOfWeek],
          enabled: alarm.enabled,
          repeatIntervalMinutes: alarm.repeatIntervalMinutes,
          maxRepeats: alarm.maxRepeats,
        },
      },
      { upsert: true, new: true, runValidators: true },
    ).lean<MedicineAlarmDocument>().exec();
    if (!document) throw new Error('Unable to persist medicine alarm');
    return document;
  }

  async delete(alarmId: string): Promise<boolean> {
    const result = await MedicineAlarmModel.deleteOne({ alarmId }).exec();
    return result.deletedCount === 1;
  }
}
