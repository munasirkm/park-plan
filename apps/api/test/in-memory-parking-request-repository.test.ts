import type { ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryParkingRequestRepository } from '../src/repositories/parking-request-repository/in-memory-parking-request-repository';

const makeRequest = (overrides: Partial<ParkingRequest> = {}): ParkingRequest => ({
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'pending',
  ...overrides,
});

describe('InMemoryParkingRequestRepository', () => {
  let repository: InMemoryParkingRequestRepository;

  beforeEach(() => {
    repository = new InMemoryParkingRequestRepository();
  });

  describe('create and getById', () => {
    it('stores a record and finds it by id', async () => {
      const record = makeRequest();
      await expect(repository.create(record)).resolves.toEqual(record);
      await expect(repository.getById(record.id)).resolves.toEqual(record);
    });

    it('rejects a duplicate id', async () => {
      await repository.create(makeRequest());
      await expect(repository.create(makeRequest())).rejects.toThrow('already exists');
    });

    it('returns undefined for an unknown id', async () => {
      await expect(repository.getById('parking_missing')).resolves.toBeUndefined();
    });

    it('loads initial records', async () => {
      const seeded = new InMemoryParkingRequestRepository([makeRequest()]);
      await expect(seeded.getById('parking_1')).resolves.toEqual(makeRequest());
    });
  });

  describe('list', () => {
    beforeEach(async () => {
      await repository.create(makeRequest({ id: 'parking_1', status: 'pending' }));
      await repository.create(makeRequest({ id: 'parking_2', status: 'approved' }));
      await repository.create(makeRequest({ id: 'parking_3', status: 'pending' }));
    });

    it('returns every record in insertion order', async () => {
      const ids = (await repository.list()).map((record) => record.id);
      expect(ids).toEqual(['parking_1', 'parking_2', 'parking_3']);
    });

    it('returns every record when the status filter is undefined', async () => {
      await expect(repository.list({ status: undefined })).resolves.toHaveLength(3);
    });

    it('filters by status', async () => {
      const ids = (await repository.list({ status: 'pending' })).map((record) => record.id);
      expect(ids).toEqual(['parking_1', 'parking_3']);
    });

    it('returns an empty array when nothing matches', async () => {
      await expect(repository.list({ status: 'checked_out' })).resolves.toEqual([]);
    });
  });

  describe('update', () => {
    it('merges the patch and persists it', async () => {
      await repository.create(makeRequest());
      const updated = await repository.update('parking_1', {
        status: 'approved',
        parkingSpotId: 'B-14',
      });
      const expected = makeRequest({ status: 'approved', parkingSpotId: 'B-14' });
      expect(updated).toEqual(expected);
      await expect(repository.getById('parking_1')).resolves.toEqual(expected);
    });

    it('keeps the id even if the patch carries another one', async () => {
      await repository.create(makeRequest());
      const patch = { id: 'parking_other', status: 'rejected' } as const;
      const updated = await repository.update('parking_1', patch);
      expect(updated?.id).toBe('parking_1');
      await expect(repository.getById('parking_other')).resolves.toBeUndefined();
    });

    it('returns undefined for an unknown id', async () => {
      await expect(
        repository.update('parking_missing', { status: 'approved' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('delete', () => {
    it('removes a record and returns true', async () => {
      await repository.create(makeRequest());
      await expect(repository.delete('parking_1')).resolves.toBe(true);
      await expect(repository.getById('parking_1')).resolves.toBeUndefined();
    });

    it('returns false for an unknown id', async () => {
      await expect(repository.delete('parking_missing')).resolves.toBe(false);
    });
  });

  describe('copies', () => {
    it('is not affected by mutating the record passed to create', async () => {
      const record = makeRequest();
      await repository.create(record);
      record.status = 'rejected';
      await expect(repository.getById('parking_1')).resolves.toEqual(makeRequest());
    });

    it('is not affected by mutating the records passed to the constructor', async () => {
      const record = makeRequest();
      const seeded = new InMemoryParkingRequestRepository([record]);
      record.status = 'rejected';
      await expect(seeded.getById('parking_1')).resolves.toEqual(makeRequest());
    });

    it.each([
      ['create', (repo: InMemoryParkingRequestRepository) => repo.create(makeRequest())],
      [
        'getById',
        async (repo: InMemoryParkingRequestRepository) => {
          await repo.create(makeRequest());
          return repo.getById('parking_1');
        },
      ],
      [
        'list',
        async (repo: InMemoryParkingRequestRepository) => {
          await repo.create(makeRequest());
          return (await repo.list())[0];
        },
      ],
      [
        'update',
        async (repo: InMemoryParkingRequestRepository) => {
          await repo.create(makeRequest());
          return repo.update('parking_1', { note: 'Late arrival' });
        },
      ],
    ])('returns a copy from %s', async (_method, act) => {
      const returned = await act(repository);
      if (!returned) {
        throw new Error('expected a record');
      }
      const before = await repository.getById('parking_1');
      returned.status = 'checked_out';
      returned.driverName = 'Changed';
      await expect(repository.getById('parking_1')).resolves.toEqual(before);
    });
  });
});
