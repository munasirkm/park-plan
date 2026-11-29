import { beforeEach, describe, expect, it } from 'vitest';
import { REQUIRED_FIELDS, validBody, withoutField } from './support/fixtures';
import { createTestApi, expectApiError, type TestApi } from './support/test-api';

describe('POST /parking-requests validation', () => {
  let api: TestApi;

  beforeEach(() => {
    api = createTestApi();
  });

  it.each(REQUIRED_FIELDS)(
    'returns 400 VALIDATION_ERROR naming %s when it is missing',
    async (field) => {
      expectApiError(await api.create(withoutField(field)), 400, 'VALIDATION_ERROR', [field]);
    },
  );

  it.each(['driverName', 'licensePlate'])(
    'returns 400 VALIDATION_ERROR naming %s when it is blank',
    async (field) => {
      const response = await api.create({ ...validBody, [field]: '   ' });
      expectApiError(response, 400, 'VALIDATION_ERROR', [field]);
    },
  );

  it.each([
    ['equal to', validBody.requestedFrom],
    ['before', '2026-11-29T17:59:59.000Z'],
  ])('returns 400 VALIDATION_ERROR when requestedUntil is %s requestedFrom', async (_, until) => {
    const response = await api.create({ ...validBody, requestedUntil: until });
    expectApiError(response, 400, 'VALIDATION_ERROR', ['requestedUntil']);
  });

  it.each(['tomorrow', '2026-11-29', '2026-11-29 18:00', '2026-02-30T18:00:00Z', ''])(
    'returns 400 VALIDATION_ERROR for the invalid date string %j',
    async (requestedFrom) => {
      const response = await api.create({ ...validBody, requestedFrom });
      expectApiError(response, 400, 'VALIDATION_ERROR', ['requestedFrom']);
    },
  );

  it('returns 400 VALIDATION_ERROR for an unknown truckType', async () => {
    const response = await api.create({ ...validBody, truckType: 'van' });
    expectApiError(response, 400, 'VALIDATION_ERROR', ['truckType']);
  });

  it('lists every invalid field at once', async () => {
    const response = await api.create({ driverName: '', truckType: 'van', requestedFrom: 'x' });
    expectApiError(response, 400, 'VALIDATION_ERROR', [
      'driverName',
      'licensePlate',
      'truckType',
      'requestedFrom',
      'requestedUntil',
    ]);
  });

  it.each(['null', '[]', '"text"', '42'])(
    'returns 400 VALIDATION_ERROR when the body is %s',
    async (body) => {
      expectApiError(await api.createRaw(body), 400, 'VALIDATION_ERROR');
    },
  );

  it('creates a pending request with a server-generated id when the body has id, status or parkingSpotId', async () => {
    const response = await api.create({
      ...validBody,
      id: 'parking_mine',
      status: 'approved',
      parkingSpotId: 'A-01',
    });
    expect(response.status).toBe(201);
    expect(response.jsonBody).toEqual({ ...validBody, id: 'parking_id-1', status: 'pending' });
  });

  it('stores nothing when validation fails', async () => {
    await api.create(withoutField('driverName'));
    await api.create({ ...validBody, requestedUntil: validBody.requestedFrom });
    expect((await api.list()).jsonBody).toEqual([]);
  });
});
