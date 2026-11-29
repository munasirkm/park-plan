import { PARKING_STATUSES } from '@park/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeRecord } from './support/fixtures';
import { createTestApi, expectApiError, type TestApi } from './support/test-api';

const pending = makeRecord({ id: 'parking_pending', status: 'pending', note: 'Original note' });
const approved = makeRecord({ id: 'parking_approved', status: 'approved', parkingSpotId: 'B-14' });
const checkedIn = makeRecord({
  id: 'parking_checked_in',
  status: 'checked_in',
  parkingSpotId: 'C-07',
});

describe('PATCH /parking-requests/{id}/status validation', () => {
  let api: TestApi;

  beforeEach(() => {
    api = createTestApi([pending, approved, checkedIn]);
  });

  it('returns 400 VALIDATION_ERROR when approving without parkingSpotId', async () => {
    const response = await api.updateStatus(pending.id, { status: 'approved' });
    expectApiError(response, 400, 'VALIDATION_ERROR', ['parkingSpotId']);
  });

  it.each(['', '   '])(
    'returns 400 VALIDATION_ERROR when approving with the blank parkingSpotId %j',
    async (parkingSpotId) => {
      const response = await api.updateStatus(pending.id, { status: 'approved', parkingSpotId });
      expectApiError(response, 400, 'VALIDATION_ERROR', ['parkingSpotId']);
    },
  );

  it.each([
    { from: pending, to: 'rejected' },
    { from: approved, to: 'checked_in' },
    { from: checkedIn, to: 'checked_out' },
  ])(
    'returns 400 VALIDATION_ERROR when parkingSpotId is sent with $from.status -> $to',
    async ({ from, to }) => {
      const response = await api.updateStatus(from.id, { status: to, parkingSpotId: 'Z-99' });
      expectApiError(response, 400, 'VALIDATION_ERROR', ['parkingSpotId']);
    },
  );

  it('returns 400 VALIDATION_ERROR naming status when it is missing', async () => {
    expectApiError(await api.updateStatus(pending.id, {}), 400, 'VALIDATION_ERROR', ['status']);
  });

  it('returns 400 VALIDATION_ERROR for an unknown status value', async () => {
    const response = await api.updateStatus(pending.id, { status: 'parked' });
    expectApiError(response, 400, 'VALIDATION_ERROR', ['status']);
  });

  it('ignores unknown fields such as note', async () => {
    const response = await api.updateStatus(pending.id, {
      status: 'rejected',
      note: 'Changed',
      driverName: 'Changed',
    });
    expect(response.status).toBe(200);
    expect(response.jsonBody).toEqual({ ...pending, status: 'rejected' });
  });

  it('leaves the request unchanged when validation fails', async () => {
    await api.updateStatus(pending.id, { status: 'approved' });
    await api.updateStatus(pending.id, { status: 'rejected', parkingSpotId: 'Z-99' });
    expect((await api.get(pending.id)).jsonBody).toEqual(pending);
  });
});

describe('GET /parking-requests?status= validation', () => {
  let api: TestApi;

  beforeEach(() => {
    api = createTestApi([pending, approved]);
  });

  it.each(['parked', '', 'APPROVED'])(
    'returns 400 VALIDATION_ERROR for the unknown status filter %j',
    async (status) => {
      const response = await api.list(`?status=${status}`);
      expectApiError(response, 400, 'VALIDATION_ERROR', ['status']);
    },
  );

  it.each(PARKING_STATUSES)('accepts the status filter %s', async (status) => {
    expect((await api.list(`?status=${status}`)).status).toBe(200);
  });
});
