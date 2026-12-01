import { DomainError } from './domain-error.js';

export function assertFiniteNonNegative(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new DomainError(`${field} must be a finite non-negative number`);
  }
}

export function assertPositive(value: number, field: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new DomainError(`${field} must be greater than zero`);
  }
}

export function addQuantity(current: number, added: number): number {
  assertFiniteNonNegative(current, 'quantity');
  assertPositive(added, 'added quantity');
  return current + added;
}

export function deductQuantity(current: number, dose: number): number {
  assertFiniteNonNegative(current, 'quantity');
  assertPositive(dose, 'dose');
  return Math.max(0, current - dose);
}
