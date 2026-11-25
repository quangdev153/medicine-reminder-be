export type ConsumptionOutcome = 'applied' | 'duplicate';

export interface AlarmOccurrenceConsumption {
  /**
   * Runs `apply` at most once per alarm occurrence (REQ-007, NFR-002).
   * Implementations MUST check the occurrence, run `apply` and record the occurrence atomically.
   * If `apply` throws, nothing is recorded and the error propagates.
   * A duplicate occurrence resolves to 'duplicate' without running `apply`.
   */
  consumeOnce(
    occurrenceId: string,
    medicineId: string,
    apply: () => Promise<void>,
  ): Promise<ConsumptionOutcome>;
}
