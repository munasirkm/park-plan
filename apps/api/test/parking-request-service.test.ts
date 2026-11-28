import { PARKING_STATUSES, type ErrorCode, type ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryParkingRequestRepository } from '../src/repositories/in-memory-parking-request-repository';
import { AppError } from '../src/services/app-error';
import { ParkingRequestService } from '../src/services/parking-request-service';

const validBody = {
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
};

const makeRecord = (overrides: Partial<ParkingRequest> = {}): ParkingRequest => ({
  ...validBody,
  truckType: 'semi',
  id: 'parking_existing',
  status: 'pending',
  ...overrides,
});

async function expectAppError(
  promise: Promise<unknown>,
  expected: { code: ErrorCode; details?: unknown },
): Promise<AppError> {
  const error = await promise.then(
    () => {
      throw new Error('Expected the promise to reject');
    },
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject(expected);
  return error as AppError;
}

describe('ParkingRequestService', () => {
  let repository: InMemoryParkingRequestRepository;
  let service: ParkingRequestService;
  let counter: number;

  const useRecords = (...records: ParkingRequest[]) => {
    repository = new InMemoryParkingRequestRepository(records);
    service = new ParkingRequestService(repository, () => `id-${++counter}`);
  };

  beforeEach(() => {
    counter = 0;
    useRecords();
  });

  describe('list', () => {
    beforeEach(() => {
      useRecords(
        makeRecord({ id: 'parking_a', status: 'pending' }),
        makeRecord({ id: 'parking_b', status: 'approved', parkingSpotId: 'B-1' }),
      );
    });

    it.each([undefined, {}])('returns every request for query %j', async (query) => {
      const ids = (await service.list(query)).map((r) => r.id);
      expect(ids).toEqual(['parking_a', 'parking_b']);
    });

    it('filters by status', async () => {
      const ids = (await service.list({ status: 'approved' })).map((r) => r.id);
      expect(ids).toEqual(['parking_b']);
    });

    it('rejects an unknown status', async () => {
      await expectAppError(service.list({ status: 'parked' }), {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'status' }],
      });
    });
  });

  describe('get', () => {
    it('returns an existing request', async () => {
      useRecords(makeRecord());
      await expect(service.get('parking_existing')).resolves.toEqual(makeRecord());
    });

    it('throws NOT_FOUND for an unknown id', async () => {
      await expectAppError(service.get('parking_missing'), { code: 'NOT_FOUND' });
    });
  });

  describe('create', () => {
    it('creates a pending request with a generated id', async () => {
      const created = await service.create(validBody);
      expect(created).toEqual({ ...validBody, id: 'parking_id-1', status: 'pending' });
      await expect(service.get('parking_id-1')).resolves.toEqual(created);
    });

    it('generates parking_<uuid> ids by default', async () => {
      const created = await new ParkingRequestService(repository).create(validBody);
      expect(created.id).toMatch(
        /^parking_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    });

    it('ignores id, status and parkingSpotId in the body', async () => {
      const created = await service.create({
        ...validBody,
        id: 'parking_mine',
        status: 'approved',
        parkingSpotId: 'A-1',
      });
      expect(created.id).toBe('parking_id-1');
      expect(created.status).toBe('pending');
      expect(created).not.toHaveProperty('parkingSpotId');
    });

    it.each(Object.keys(validBody))('rejects a body without %s', async (field) => {
      const body: Record<string, unknown> = { ...validBody };
      delete body[field];
      await expectAppError(service.create(body), {
        code: 'VALIDATION_ERROR',
        details: [{ field }],
      });
      await expect(service.list()).resolves.toEqual([]);
    });

    it.each([[null], ['text'], [[]]])('rejects a non-object body %j', async (body) => {
      await expectAppError(service.create(body), { code: 'VALIDATION_ERROR' });
    });

    it.each([
      ['equal to', validBody.requestedFrom],
      ['before', '2026-11-29T17:00:00.000Z'],
    ])('rejects requestedUntil %s requestedFrom', async (_label, requestedUntil) => {
      await expectAppError(service.create({ ...validBody, requestedUntil }), {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'requestedUntil' }],
      });
      await expect(service.list()).resolves.toEqual([]);
    });

    it('reports schema errors before the date range check', async () => {
      await expectAppError(
        service.create({ ...validBody, driverName: '', requestedUntil: validBody.requestedFrom }),
        { code: 'VALIDATION_ERROR', details: [{ field: 'driverName' }] },
      );
    });
  });

  describe('updateStatus', () => {
    it('runs the full lifecycle: create, approve, check in, check out', async () => {
      const created = await service.create(validBody);

      const approved = await service.updateStatus(created.id, {
        status: 'approved',
        parkingSpotId: 'B-14',
      });
      expect(approved).toEqual({ ...created, status: 'approved', parkingSpotId: 'B-14' });

      const checkedIn = await service.updateStatus(created.id, { status: 'checked_in' });
      expect(checkedIn).toEqual({ ...approved, status: 'checked_in' });

      const checkedOut = await service.updateStatus(created.id, { status: 'checked_out' });
      expect(checkedOut).toEqual({ ...approved, status: 'checked_out' });

      await expect(service.get(created.id)).resolves.toEqual(checkedOut);
    });

    it('rejects a pending request without a spot', async () => {
      useRecords(makeRecord());
      const rejected = await service.updateStatus('parking_existing', { status: 'rejected' });
      expect(rejected.status).toBe('rejected');
      expect(rejected).not.toHaveProperty('parkingSpotId');
    });

    it('throws INVALID_TRANSITION with the current status and allowed transitions', async () => {
      useRecords(makeRecord());
      await expectAppError(service.updateStatus('parking_existing', { status: 'checked_in' }), {
        code: 'INVALID_TRANSITION',
        details: { currentStatus: 'pending', allowedTransitions: ['approved', 'rejected'] },
      });
    });

    it.each(['rejected', 'checked_out'] as const)(
      'allows no change from the final status %s',
      async (status) => {
        useRecords(makeRecord({ status }));
        for (const target of PARKING_STATUSES) {
          await expectAppError(service.updateStatus('parking_existing', { status: target }), {
            code: 'INVALID_TRANSITION',
            details: { currentStatus: status, allowedTransitions: [] },
          });
        }
      },
    );

    it('requires parkingSpotId when approving', async () => {
      useRecords(makeRecord());
      await expectAppError(service.updateStatus('parking_existing', { status: 'approved' }), {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'parkingSpotId' }],
      });
    });

    it('rejects parkingSpotId on any other transition', async () => {
      useRecords(makeRecord());
      await expectAppError(
        service.updateStatus('parking_existing', { status: 'rejected', parkingSpotId: 'A-1' }),
        { code: 'VALIDATION_ERROR', details: [{ field: 'parkingSpotId' }] },
      );
    });

    it('rejects an invalid body', async () => {
      useRecords(makeRecord());
      await expectAppError(service.updateStatus('parking_existing', { status: 'parked' }), {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'status' }],
      });
    });

    it('ignores unknown fields such as note', async () => {
      useRecords(makeRecord({ note: 'Original' }));
      const updated = await service.updateStatus('parking_existing', {
        status: 'rejected',
        note: 'Changed',
        driverName: 'Changed',
      });
      expect(updated).toEqual(makeRecord({ note: 'Original', status: 'rejected' }));
    });

    it('leaves the request unchanged when a check fails', async () => {
      useRecords(makeRecord());
      await expectAppError(service.updateStatus('parking_existing', { status: 'approved' }), {
        code: 'VALIDATION_ERROR',
      });
      await expect(service.get('parking_existing')).resolves.toEqual(makeRecord());
    });

    describe('check order', () => {
      it('returns 409 before 400 when approving a checked_out request without a spot', async () => {
        useRecords(makeRecord({ status: 'checked_out', parkingSpotId: 'A-1' }));
        await expectAppError(service.updateStatus('parking_existing', { status: 'approved' }), {
          code: 'INVALID_TRANSITION',
          details: { currentStatus: 'checked_out', allowedTransitions: [] },
        });
      });

      it('validates the body before looking up the request', async () => {
        await expectAppError(service.updateStatus('parking_missing', { status: 'parked' }), {
          code: 'VALIDATION_ERROR',
        });
      });

      it('looks up the request before checking target status rules', async () => {
        await expectAppError(service.updateStatus('parking_missing', { status: 'approved' }), {
          code: 'NOT_FOUND',
        });
      });
    });
  });

  describe('delete', () => {
    it.each(PARKING_STATUSES)('deletes a %s request', async (status) => {
      useRecords(makeRecord({ status }));
      await expect(service.delete('parking_existing')).resolves.toBeUndefined();
      await expectAppError(service.get('parking_existing'), { code: 'NOT_FOUND' });
    });

    it('throws NOT_FOUND for an unknown id', async () => {
      await expectAppError(service.delete('parking_missing'), { code: 'NOT_FOUND' });
    });
  });
});

describe('AppError', () => {
  it('is an Error with a code, message and optional details', () => {
    const error = new AppError('NOT_FOUND', 'Missing');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AppError');
    expect(error.message).toBe('Missing');
    expect(error.details).toBeUndefined();
  });
});
