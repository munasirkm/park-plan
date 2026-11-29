import type { ParkingRequest } from '@park/shared';

export const validBody = {
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
} as const;

export const REQUIRED_FIELDS = Object.keys(validBody) as (keyof typeof validBody)[];

export const withoutField = (field: string): Record<string, unknown> =>
  Object.fromEntries(Object.entries(validBody).filter(([key]) => key !== field));

export const makeRecord = (overrides: Partial<ParkingRequest> = {}): ParkingRequest => ({
  ...validBody,
  id: 'parking_existing',
  status: 'pending',
  ...overrides,
});
