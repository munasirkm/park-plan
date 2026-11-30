import { beforeEach, describe, expect, it } from 'vitest';
import { withErrorHandling } from '../src/core/http/with-error-handling';
import { makeRecord, validBody } from './support/fixtures';
import { createTestApi, expectApiError, makeRequest, type TestApi } from './support/test-api';

const pending = makeRecord({ id: 'parking_pending', status: 'pending' });
const approved = makeRecord({ id: 'parking_approved', status: 'approved', parkingSpotId: 'B-14' });
const checkedOut = makeRecord({
  id: 'parking_checked_out',
  status: 'checked_out',
  parkingSpotId: 'A-01',
});

describe('parking request HTTP handlers', () => {
  let api: TestApi;

  beforeEach(() => {
    api = createTestApi([pending, approved, checkedOut]);
  });

  describe('GET /parking-requests', () => {
    it('returns 200 with every request', async () => {
      const response = await api.list();
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual([pending, approved, checkedOut]);
    });

    it('returns only approved requests for ?status=approved', async () => {
      const response = await api.list('?status=approved');
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual([approved]);
    });
  });

  describe('GET /parking-requests/{id}', () => {
    it('returns 200 with the request', async () => {
      const response = await api.get(pending.id);
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual(pending);
    });

    it('returns 404 NOT_FOUND for an unknown id', async () => {
      expectApiError(await api.get('parking_missing'), 404, 'NOT_FOUND');
    });
  });

  describe('POST /parking-requests', () => {
    it('returns 201 with the created request and a Location header', async () => {
      const response = await api.create(validBody);
      expect(response.status).toBe(201);
      expect(response.headers).toEqual({ Location: '/api/parking-requests/parking_id-1' });
      expect(response.jsonBody).toEqual({ ...validBody, id: 'parking_id-1', status: 'pending' });
      expect((await api.get('parking_id-1')).jsonBody).toEqual(response.jsonBody);
    });

    it('builds the Location header from the request path', async () => {
      const response = await api.create(validBody, '/?source=test');
      expect(response.headers).toEqual({ Location: '/api/parking-requests/parking_id-1' });
    });

    it.each([
      ['malformed JSON', '{"driverName":'],
      ['an empty body', ''],
      ['a whitespace-only body', '  \n'],
    ])('returns 400 VALIDATION_ERROR for %s', async (_label, body) => {
      expectApiError(await api.createRaw(body), 400, 'VALIDATION_ERROR');
    });
  });

  describe('PATCH /parking-requests/{id}/status', () => {
    it('returns 200 with the updated request', async () => {
      const response = await api.updateStatus(pending.id, {
        status: 'approved',
        parkingSpotId: 'C-07',
      });
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual({ ...pending, status: 'approved', parkingSpotId: 'C-07' });
    });

    it('returns 409 INVALID_TRANSITION in the standard error shape for an invalid transition', async () => {
      const response = await api.updateStatus(checkedOut.id, { status: 'approved' });
      expect(response.status).toBe(409);
      expect(response.jsonBody).toEqual({
        error: {
          code: 'INVALID_TRANSITION',
          message: expect.any(String),
          details: { currentStatus: 'checked_out', allowedTransitions: [] },
        },
      });
    });

    it('returns 404 NOT_FOUND for an unknown id', async () => {
      const response = await api.updateStatus('parking_missing', { status: 'rejected' });
      expectApiError(response, 404, 'NOT_FOUND');
    });

    it('returns 400 for malformed JSON before looking up the request', async () => {
      const response = await api.updateStatusRaw('parking_missing', 'not json');
      expectApiError(response, 400, 'VALIDATION_ERROR');
    });
  });

  describe('DELETE /parking-requests/{id}', () => {
    it('returns 204 with no body for an existing id, then GET returns 404', async () => {
      expect(await api.remove(approved.id)).toEqual({ status: 204 });
      expectApiError(await api.get(approved.id), 404, 'NOT_FOUND');
    });

    it('returns 404 NOT_FOUND for an unknown id', async () => {
      expectApiError(await api.remove('parking_missing'), 404, 'NOT_FOUND');
    });
  });

  describe('unexpected errors', () => {
    it('returns a generic 500 and logs the error without leaking it', async () => {
      const failing = withErrorHandling(async () => {
        throw new Error('database password is hunter2');
      });
      const response = await failing(makeRequest({ method: 'GET' }), api.context);

      expectApiError(response, 500, 'INTERNAL_ERROR');
      expect(JSON.stringify(response.jsonBody)).not.toContain('hunter2');
      expect(api.logs).toHaveLength(1);
      expect(api.logs[0]?.level).toBe('error');
    });
  });
});
