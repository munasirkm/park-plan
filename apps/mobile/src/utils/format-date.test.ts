import { describe, expect, it } from '@jest/globals';
import { formatDateRange, formatDateTime } from './format-date';

const utcEnGb = { locale: 'en-GB', timeZone: 'UTC' };

describe('formatDateTime', () => {
  it('formats an ISO date-time as day, month and 24-hour time', () => {
    expect(formatDateTime('2026-11-29T18:00:00.000Z', utcEnGb)).toBe('29 Nov, 18:00');
  });

  it('converts to the given time zone', () => {
    expect(
      formatDateTime('2026-11-29T18:00:00.000Z', { locale: 'en-GB', timeZone: 'Europe/Warsaw' }),
    ).toBe('29 Nov, 19:00');
  });

  it('returns the input unchanged when it is not a date', () => {
    expect(formatDateTime('not a date', utcEnGb)).toBe('not a date');
  });
});

describe('formatDateRange', () => {
  it('joins both ends with an arrow', () => {
    expect(formatDateRange('2026-11-29T18:00:00.000Z', '2026-11-30T06:00:00.000Z', utcEnGb)).toBe(
      '29 Nov, 18:00 → 30 Nov, 06:00',
    );
  });
});
