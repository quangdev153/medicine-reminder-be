import { DomainError } from './domain-error.js';
import { isMedicineUnit, type MedicineUnit } from './medicine-unit.js';
import { addQuantity, assertFiniteNonNegative, assertPositive, deductQuantity } from './quantity.js';

export type MedicineState = 'active' | 'trash';

export interface MedicineProps {
  id: string;
  name?: string | null;
  quantity: number;
  unit: MedicineUnit;
  dose: number;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  state?: MedicineState;
}

interface MedicineStateData extends Omit<Required<MedicineProps>, 'name'> {
  name: string | null;
}

export class Medicine {
  private constructor(private readonly props: MedicineStateData) {}

  static create(input: MedicineProps): Medicine {
    const name = input.name?.trim() || null;
    const photoUrl = input.photoUrl?.trim() || null;
    const photoPublicId = input.photoPublicId?.trim() || null;
    if (!name && !photoUrl) throw new DomainError('medicine name or photo is required');
    if (!isMedicineUnit(input.unit)) throw new DomainError('unit is not supported');
    assertFiniteNonNegative(input.quantity, 'quantity');
    assertPositive(input.dose, 'dose');
    return new Medicine({
      ...input,
      name,
      photoUrl,
      photoPublicId,
      state: input.state ?? 'active',
    });
  }

  get id(): string { return this.props.id; }
  get name(): string | null { return this.props.name; }
  get quantity(): number { return this.props.quantity; }
  get unit(): MedicineUnit { return this.props.unit; }
  get dose(): number { return this.props.dose; }
  get photoUrl(): string | null { return this.props.photoUrl; }
  get photoPublicId(): string | null { return this.props.photoPublicId; }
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
    const normalizedName = name.trim() || null;
    if (!normalizedName && !this.props.photoUrl) throw new DomainError('medicine name or photo is required');
    if (!isMedicineUnit(unit)) throw new DomainError('unit is not supported');
    if (unit !== this.props.unit) throw new DomainError('unit changes are not supported');
    assertPositive(dose, 'dose');
    this.props.name = normalizedName;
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
