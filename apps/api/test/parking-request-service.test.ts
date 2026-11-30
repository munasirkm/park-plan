import { PARKING_STATUSES, type ErrorCode, type ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryParkingRequestRepository } from '../src/repositories/parking-request-repository/in-memory-parking-request-repository';
import { AppError } from '../src/core/http/app-error';
import { ParkingRequestService } from '../src/services/parking-request-service/parking-request-service';
import { makeRecord, validBody } from './support/fixtures';

async function expectAppError(
  promise: Promise<unknown>,
  expected: { code: ErrorCode; details?: unknown },
): Promise<void> {
  const error = await promise.then(
    () => {
      throw new Error('Expected the promise to reject');
    },
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject(expected);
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
  });

  describe('get', () => {
    it('returns an existing request', async () => {
      useRecords(makeRecord());
      await expect(service.get('parking_existing')).resolves.toEqual(makeRecord());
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
  });

  describe('check order', () => {
    it('returns 409 before 400 when approving a checked_out request without a spot', async () => {
      useRecords(makeRecord({ status: 'checked_out', parkingSpotId: 'A-1' }));
      await expectAppError(service.updateStatus('parking_existing', { status: 'approved' }), {
        code: 'INVALID_TRANSITION',
        details: { currentStatus: 'checked_out', allowedTransitions: [] },
      });
    });

    it('validates the status body before looking up the request', async () => {
      await expectAppError(service.updateStatus('parking_missing', { status: 'parked' }), {
        code: 'VALIDATION_ERROR',
      });
    });

    it('looks up the request before checking target status rules', async () => {
      await expectAppError(service.updateStatus('parking_missing', { status: 'approved' }), {
        code: 'NOT_FOUND',
      });
    });

    it('reports schema errors before the date range check on create', async () => {
      await expectAppError(
        service.create({ ...validBody, driverName: '', requestedUntil: validBody.requestedFrom }),
        { code: 'VALIDATION_ERROR', details: [{ field: 'driverName' }] },
      );
    });
  });

  describe('unknown id', () => {
    it.each([
      ['get', (s: ParkingRequestService) => s.get('parking_missing')],
      [
        'updateStatus',
        (s: ParkingRequestService) => s.updateStatus('parking_missing', { status: 'rejected' }),
      ],
      ['delete', (s: ParkingRequestService) => s.delete('parking_missing')],
    ])('%s throws NOT_FOUND', async (_method, act) => {
      await expectAppError(act(service), { code: 'NOT_FOUND' });
    });
  });

  describe('delete', () => {
    it.each(PARKING_STATUSES)('deletes a %s request', async (status) => {
      useRecords(makeRecord({ status }));
      await expect(service.delete('parking_existing')).resolves.toBeUndefined();
      await expectAppError(service.get('parking_existing'), { code: 'NOT_FOUND' });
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
