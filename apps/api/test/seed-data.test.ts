import { PARKING_STATUSES, TRUCK_TYPES, parkingRequestSchema } from '@park/shared';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../src/repositories/parking-request-repository/seed-data';

const HOUR = 60 * 60 * 1000;
const NOW = new Date('2026-11-29T10:30:00Z');
const seed = createSeedData(NOW);

const durationHours = (from: string, until: string) =>
  (Date.parse(until) - Date.parse(from)) / HOUR;

describe('createSeedData', () => {
  it('returns 8 to 12 valid records with unique ids', () => {
    expect(seed.length).toBeGreaterThanOrEqual(8);
    expect(seed.length).toBeLessThanOrEqual(12);
    for (const record of seed) {
      expect(parkingRequestSchema.parse(record)).toEqual(record);
      expect(record.id).toMatch(/^parking_[0-9a-f-]{36}$/);
      expect(Date.parse(record.requestedUntil)).toBeGreaterThan(Date.parse(record.requestedFrom));
    }
    expect(new Set(seed.map((record) => record.id)).size).toBe(seed.length);
  });

  it('covers every status and truck type', () => {
    expect(new Set(seed.map((record) => record.status))).toEqual(new Set(PARKING_STATUSES));
    expect(new Set(seed.map((record) => record.truckType))).toEqual(new Set(TRUCK_TYPES));
  });

  it('assigns a spot exactly to approved, checked-in and checked-out requests', () => {
    for (const record of seed) {
      const needsSpot = ['approved', 'checked_in', 'checked_out'].includes(record.status);
      expect(record.parkingSpotId !== undefined, record.id).toBe(needsSpot);
    }
  });

  it('includes an approved tanker', () => {
    expect(seed.some((r) => r.truckType === 'tanker' && r.status === 'approved')).toBe(true);
  });

  it('includes a request longer than 24 hours', () => {
    expect(seed.some((r) => durationHours(r.requestedFrom, r.requestedUntil) > 24)).toBe(true);
  });

  it.each([
    '2026-11-29T00:30:00Z',
    '2026-11-29T05:00:00Z',
    '2026-11-29T12:00:00Z',
    '2026-11-29T23:30:00Z',
  ])('includes a request overlapping tonight (18:00–06:00 UTC) when started at %s', (startedAt) => {
    const now = new Date(startedAt);
    const tonightStart = new Date(now).setUTCHours(18, 0, 0, 0);
    const tonightEnd = tonightStart + 12 * HOUR;
    const overlapping = createSeedData(now).filter(
      (r) =>
        Date.parse(r.requestedFrom) < tonightEnd && Date.parse(r.requestedUntil) > tonightStart,
    );
    expect(overlapping.length).toBeGreaterThan(0);
  });

  it('returns fresh objects on every call', () => {
    const first = createSeedData(NOW);
    first[0]!.status = 'rejected';
    expect(createSeedData(NOW)).toEqual(seed);
  });
});
