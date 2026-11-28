import { describe, expect, it } from 'vitest';
import {
  createParkingRequestSchema,
  formatZodIssues,
  isApiErrorBody,
  listQuerySchema,
  updateStatusSchema,
  validateDateRange,
} from '../src';

const validCreate = {
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00Z',
  requestedUntil: '2026-11-30T06:00:00Z',
};

describe('createParkingRequestSchema', () => {
  it('accepts a valid body and strips server-set and unknown fields', () => {
    const result = createParkingRequestSchema.parse({
      ...validCreate,
      id: 'parking_x',
      status: 'approved',
      parkingSpotId: 'A1',
      extra: true,
    });
    expect(result).toEqual({
      ...validCreate,
      requestedFrom: '2026-11-29T18:00:00.000Z',
      requestedUntil: '2026-11-30T06:00:00.000Z',
    });
  });

  it('normalises offsets to UTC', () => {
    const result = createParkingRequestSchema.parse({
      ...validCreate,
      requestedFrom: '2026-11-29T20:00:00+02:00',
    });
    expect(result.requestedFrom).toBe('2026-11-29T18:00:00.000Z');
  });

  it.each(Object.keys(validCreate))('names %s when it is missing', (field) => {
    const body: Record<string, unknown> = { ...validCreate };
    delete body[field];
    const result = createParkingRequestSchema.safeParse(body);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatZodIssues(result.error).map((issue) => issue.field)).toEqual([field]);
    }
  });

  it('lists every invalid field', () => {
    const result = createParkingRequestSchema.safeParse({
      ...validCreate,
      driverName: '   ',
      truckType: 'van',
      requestedFrom: 'tomorrow',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatZodIssues(result.error).map((issue) => issue.field)).toEqual([
        'driverName',
        'truckType',
        'requestedFrom',
      ]);
    }
  });

  it('does not check date order', () => {
    const result = createParkingRequestSchema.safeParse({
      ...validCreate,
      requestedUntil: validCreate.requestedFrom,
    });
    expect(result.success).toBe(true);
  });
});

describe('validateDateRange', () => {
  it('accepts requestedUntil after requestedFrom', () => {
    expect(validateDateRange(validCreate)).toEqual([]);
  });

  it.each([
    ['equal', '2026-11-29T18:00:00Z'],
    ['before', '2026-11-29T17:59:59Z'],
  ])('rejects requestedUntil %s requestedFrom', (_label, requestedUntil) => {
    expect(validateDateRange({ ...validCreate, requestedUntil })).toEqual([
      { field: 'requestedUntil', message: 'Must be later than requestedFrom' },
    ]);
  });
});

describe('updateStatusSchema', () => {
  it('does not require parkingSpotId when approving', () => {
    expect(updateStatusSchema.safeParse({ status: 'approved' }).success).toBe(true);
  });

  it('strips unknown fields', () => {
    expect(updateStatusSchema.parse({ status: 'rejected', note: 'x' })).toEqual({
      status: 'rejected',
    });
  });

  it('rejects an unknown status and a blank parkingSpotId', () => {
    const result = updateStatusSchema.safeParse({ status: 'parked', parkingSpotId: ' ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatZodIssues(result.error).map((issue) => issue.field)).toEqual([
        'status',
        'parkingSpotId',
      ]);
    }
  });
});

describe('listQuerySchema', () => {
  it('accepts no status and a known status', () => {
    expect(listQuerySchema.parse({})).toEqual({});
    expect(listQuerySchema.parse({ status: 'approved' })).toEqual({ status: 'approved' });
  });

  it('rejects an unknown status', () => {
    expect(listQuerySchema.safeParse({ status: 'parked' }).success).toBe(false);
  });
});

describe('formatZodIssues', () => {
  it('labels root-level issues', () => {
    const result = createParkingRequestSchema.safeParse('not an object');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatZodIssues(result.error)).toEqual([
        { field: '(root)', message: expect.any(String) },
      ]);
    }
  });
});

describe('isApiErrorBody', () => {
  it('accepts the standard error shape', () => {
    expect(isApiErrorBody({ error: { code: 'NOT_FOUND', message: 'Not found' } })).toBe(true);
    expect(
      isApiErrorBody({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid', details: [{ field: 'x' }] },
      }),
    ).toBe(true);
  });

  it.each([
    null,
    'error',
    {},
    { error: { code: 'TEAPOT', message: 'x' } },
    { error: { code: 'NOT_FOUND' } },
  ])('rejects %j', (value) => {
    expect(isApiErrorBody(value)).toBe(false);
  });
});
