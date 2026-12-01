import { describe, expect, it } from 'vitest';
import { dailyDoseSummaryQuerySchema } from '../../../src/interface/http/dose-log-schemas.js';

describe('dailyDoseSummaryQuerySchema', () => {
  it('accepts only a real calendar date in YYYY-MM-DD form', () => {
    expect(dailyDoseSummaryQuerySchema.parse({ date: '2024-02-29' })).toEqual({ date: '2024-02-29' });
    for (const date of ['2026-02-29', '2026-13-01', '26-01-01', '2026-2-01']) {
      expect(dailyDoseSummaryQuerySchema.safeParse({ date }).success).toBe(false);
    }
  });
});
