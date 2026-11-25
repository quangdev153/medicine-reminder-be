import { DomainError } from './domain-error.js';
import { isMedicineUnit, type MedicineUnit } from './medicine-unit.js';
import { addQuantity, assertFiniteNonNegative, assertPositive, deductQuantity } from './quantity.js';

export type MedicineState = 'active' | 'trash';

export interface MedicineProps {
  id: string;
  name: string;
  quantity: number;
  unit: MedicineUnit;
  dose: number;
  state?: MedicineState;
}

export class Medicine {
  private constructor(private readonly props: Required<MedicineProps>) {}

  static create(input: MedicineProps): Medicine {
    if (!input.name.trim()) throw new DomainError('name must not be empty');
    if (!isMedicineUnit(input.unit)) throw new DomainError('unit is not supported');
    assertFiniteNonNegative(input.quantity, 'quantity');
    assertPositive(input.dose, 'dose');
    return new Medicine({ ...input, state: input.state ?? 'active' });
  }

  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get quantity(): number { return this.props.quantity; }
  get unit(): MedicineUnit { return this.props.unit; }
  get dose(): number { return this.props.dose; }
  get state(): MedicineState { return this.props.state; }
  get needsRestockWarning(): boolean { return this.props.quantity === 0; }

  addStock(amount: number): void {
    this.ensureActive();
    this.props.quantity = addQuantity(this.props.quantity, amount);
  }

  confirmTaken(): void {
    this.ensureActive();
    this.props.quantity = deductQuantity(this.props.quantity, this.props.dose);
  }

  updateMetadata(name: string, unit: MedicineUnit, dose: number): void {
    this.ensureActive();
    if (!name.trim()) throw new DomainError('name must not be empty');
    if (!isMedicineUnit(unit)) throw new DomainError('unit is not supported');
    if (unit !== this.props.unit) throw new DomainError('unit changes are not supported');
    assertPositive(dose, 'dose');
    this.props.name = name;
    this.props.dose = dose;
  }

  moveToTrash(): void {
    this.ensureActive();
    this.props.state = 'trash';
  }

  restore(): void {
    if (this.props.state !== 'trash') throw new DomainError('medicine is not in trash');
    this.props.state = 'active';
  }

  private ensureActive(): void {
    if (this.props.state !== 'active') throw new DomainError('trash medicine is read-only');
  }
}
