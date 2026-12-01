import type {
  DailyDoseSummary,
  DoseLogDocument,
  DoseLogRepository,
  CreateDoseLogInput,
} from '../../usecase/dose-log-repository.js';

const DAILY_SUMMARY_TIME_ZONE = 'Asia/Ho_Chi_Minh';
import { DoseLogModel } from './dose-log-model.js';

export class MongooseDoseLogRepository implements DoseLogRepository {
  async findByAlarmOccurrenceId(alarmOccurrenceId: string): Promise<DoseLogDocument | null> {
    return DoseLogModel.findOne({ alarmOccurrenceId }).lean<DoseLogDocument>().exec();
  }

  async create(input: CreateDoseLogInput): Promise<DoseLogDocument> {
    const [document] = await DoseLogModel.create([input]);
    return document.toObject() as DoseLogDocument;
  }

  async listAll(): Promise<DoseLogDocument[]> {
    return DoseLogModel.find({}).sort({ takenAt: -1 }).lean<DoseLogDocument[]>().exec();
  }

  async listByMedicineId(medicineId: string): Promise<DoseLogDocument[]> {
    return DoseLogModel.find({ medicineId })
      .sort({ takenAt: -1 })
      .lean<DoseLogDocument[]>()
      .exec();
  }

  async summarizeByDate(date: string, timeZone: string): Promise<DailyDoseSummary[]> {
    if (timeZone !== DAILY_SUMMARY_TIME_ZONE) throw new Error('Unsupported summary timezone');
    return DoseLogModel.aggregate<DailyDoseSummary>([
      {
        $match: {
          $expr: {
            $eq: [
              { $dateToString: { date: '$takenAt', format: '%Y-%m-%d', timezone: timeZone } },
              date,
            ],
          },
        },
      },
      {
        $group: {
          _id: '$medicineId',
          takenCount: { $sum: 1 },
          totalPillsTaken: { $sum: '$pillsTaken' },
        },
      },
      { $project: { _id: 0, medicineId: '$_id', takenCount: 1, totalPillsTaken: 1 } },
      { $sort: { medicineId: 1 } },
    ]).exec();
  }
}
