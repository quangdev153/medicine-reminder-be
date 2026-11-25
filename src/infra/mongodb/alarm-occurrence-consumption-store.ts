import { Schema, model, models, type Model } from 'mongoose';
import type { ConsumptionOutcome } from '../../usecase/alarm-occurrence-consumption.js';
import { DomainError } from '../../domain/domain-error.js';
import { MongooseMedicineRepository } from './mongoose-medicine-repository.js';
import { isAlarmOccurrenceDuplicate, withMongoTransaction } from './mongoose-connection.js';

interface AlarmOccurrenceDocument {
  alarmOccurrenceId: string;
  medicineId: string;
}

const alarmOccurrenceSchema = new Schema<AlarmOccurrenceDocument>(
  {
    alarmOccurrenceId: { type: String, required: true, unique: true, index: true },
    medicineId: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

const AlarmOccurrenceModel: Model<AlarmOccurrenceDocument> =
  models.AlarmOccurrenceConsumption ?? model<AlarmOccurrenceDocument>(
    'AlarmOccurrenceConsumption',
    alarmOccurrenceSchema,
  );

export class MongoAlarmOccurrenceConsumptionStore {
  constructor(private readonly medicines = new MongooseMedicineRepository()) {}

  async consumeOnce(
    occurrenceId: string,
    medicineId: string,
    apply: (context: { session: import('mongoose').ClientSession }) => Promise<void>,
  ): Promise<ConsumptionOutcome> {
    try {
      return await withMongoTransaction(async (context) => {
        const existing = await AlarmOccurrenceModel.findOne({ alarmOccurrenceId: occurrenceId })
          .session(context.session)
          .lean()
          .exec();
        if (existing) return 'duplicate';

        await AlarmOccurrenceModel.create(
          [{ alarmOccurrenceId: occurrenceId, medicineId }],
          { session: context.session },
        );
        await apply(context);
        return 'applied';
      });
    } catch (error) {
      if (isAlarmOccurrenceDuplicate(error)) return 'duplicate';
      if (error instanceof DomainError) throw error;
      throw error;
    }
  }
}
