import mongoose, { type ClientSession } from 'mongoose';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DomainError } from '../../domain/domain-error.js';

export interface MongoTransactionContext {
  session: ClientSession;
}

const transactionContext = new AsyncLocalStorage<MongoTransactionContext>();

export function currentMongoTransactionContext(): MongoTransactionContext | undefined {
  return transactionContext.getStore();
}

export async function connectMongo(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new DomainError('MongoDB connection is not configured');
  await mongoose.connect(uri);
}

export async function withMongoTransaction<T>(
  operation: (context: MongoTransactionContext) => Promise<T>,
): Promise<T> {
  if (mongoose.connection.readyState !== 1) {
    throw new DomainError('MongoDB connection is not available');
  }

  const session = await mongoose.startSession();
  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await transactionContext.run({ session }, () => operation({ session }));
    });
    if (result === undefined) throw new DomainError('MongoDB transaction did not produce a result');
    return result;
  } finally {
    await session.endSession();
  }
}

export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

export function isAlarmOccurrenceDuplicate(error: unknown): boolean {
  if (!isDuplicateKeyError(error) || typeof error !== 'object' || error === null) return false;
  const details = error as { keyPattern?: Record<string, unknown>; message?: string };
  return details.keyPattern?.alarmOccurrenceId === 1
    || details.message?.includes('alarmOccurrenceId_1') === true;
}
