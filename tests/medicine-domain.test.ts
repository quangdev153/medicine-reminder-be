import { describe, expect, it } from 'vitest';
import { DomainError } from '../src/domain/domain-error.js';
import { Medicine } from '../src/domain/medicine.js';

describe('Medicine', () => {
  it('creates zero-stock medicine and exposes restock warning', () => {
    const medicine = Medicine.create({
      id: 'med-1',
      name: 'Medication',
      quantity: 0,
      unit: 'viên',
      dose: 0.5,
    });

    expect(medicine.state).toBe('active');
    expect(medicine.quantity).toBe(0);
    expect(medicine.needsRestockWarning).toBe(true);
  });

  it('rejects invalid create input and non-positive stock additions', () => {
    expect(() => Medicine.create({
      id: 'med-1', name: ' ', quantity: 1, unit: 'viên', dose: 1,
    })).toThrow(DomainError);
    expect(() => Medicine.create({
      id: 'med-1', name: 'Medication', quantity: -1, unit: 'viên', dose: 1,
    })).toThrow(DomainError);

    const medicine = Medicine.create({
      id: 'med-1', name: 'Medication', quantity: 1, unit: 'viên', dose: 0.5,
    });
    expect(() => medicine.addStock(0)).toThrow(DomainError);
    expect(() => medicine.addStock(-1)).toThrow(DomainError);
    expect(medicine.quantity).toBe(1);
  });

  it('adds stock cumulatively and clamps taken confirmation at zero', () => {
    const medicine = Medicine.create({
      id: 'med-1', name: 'Medication', quantity: 1, unit: 'viên', dose: 1.5,
    });
    medicine.addStock(0.5);
    expect(medicine.quantity).toBe(1.5);
    medicine.confirmTaken();
    expect(medicine.quantity).toBe(0);
    expect(medicine.needsRestockWarning).toBe(true);
  });

  it('enforces active/trash lifecycle and restores retained fields', () => {
    const medicine = Medicine.create({
      id: 'med-1', name: 'Medication', quantity: 3, unit: 'gói', dose: 1,
    });
    medicine.moveToTrash();
    expect(() => medicine.updateMetadata('Changed', 'gói', 1)).toThrow(DomainError);
    expect(() => medicine.confirmTaken()).toThrow(DomainError);
    medicine.restore();
    expect(medicine.state).toBe('active');
    expect(medicine.quantity).toBe(3);
    expect(medicine.name).toBe('Medication');
  });
});
