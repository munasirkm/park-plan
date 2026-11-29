import {
  HttpRequest,
  InvocationContext,
  type HttpResponseInit,
  type LogLevel,
} from '@azure/functions';
import { isApiErrorBody, type ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createParkingRequestHandlers,
  type ParkingRequestHandlers,
} from '../src/handlers/parking-request-handlers';
import { withErrorHandling } from '../src/http/with-error-handling';
import { InMemoryParkingRequestRepository } from '../src/repositories/in-memory-parking-request-repository';
import { ParkingRequestService } from '../src/services/parking-request-service';

const BASE_URL = 'http://localhost:7071/api/parking-requests';

const validBody = {
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
} as const;

const pending: ParkingRequest = { ...validBody, id: 'parking_pending', status: 'pending' };
const approved: ParkingRequest = {
  ...validBody,
  id: 'parking_approved',
  status: 'approved',
  parkingSpotId: 'B-14',
};
const checkedOut: ParkingRequest = {
  ...validBody,
  id: 'parking_checked_out',
  status: 'checked_out',
  parkingSpotId: 'A-01',
};

interface RequestInit {
  method: string;
  path?: string;
  id?: string;
  body?: unknown;
  rawBody?: string;
}

const makeRequest = ({ method, path = '', id, body, rawBody }: RequestInit): HttpRequest =>
  new HttpRequest({
    method,
    url: `${BASE_URL}${id ? `/${id}` : ''}${path}`,
    params: id ? { id } : {},
    body: { string: rawBody ?? (body === undefined ? '' : JSON.stringify(body)) },
  });

const expectError = (response: HttpResponseInit, status: number, code: string) => {
  expect(response.status).toBe(status);
  expect(isApiErrorBody(response.jsonBody)).toBe(true);
  expect(response.jsonBody.error.code).toBe(code);
};

describe('parking request HTTP handlers', () => {
  let handlers: ParkingRequestHandlers;
  let context: InvocationContext;
  let logged: { level: LogLevel; args: unknown[] }[];

  beforeEach(() => {
    const repository = new InMemoryParkingRequestRepository([pending, approved, checkedOut]);
    let counter = 0;
    handlers = createParkingRequestHandlers(
      new ParkingRequestService(repository, () => `id-${++counter}`),
    );
    logged = [];
    context = new InvocationContext({
      functionName: 'test',
      logHandler: (level, ...args) => logged.push({ level, args }),
    });
  });

  describe('GET /parking-requests', () => {
    it('returns every request', async () => {
      const response = await handlers.listParkingRequests(makeRequest({ method: 'GET' }), context);
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual([pending, approved, checkedOut]);
    });

    it('returns only requests with the given status', async () => {
      const response = await handlers.listParkingRequests(
        makeRequest({ method: 'GET', path: '?status=approved' }),
        context,
      );
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual([approved]);
    });

    it('returns 400 for an unknown status', async () => {
      const response = await handlers.listParkingRequests(
        makeRequest({ method: 'GET', path: '?status=parked' }),
        context,
      );
      expectError(response, 400, 'VALIDATION_ERROR');
      expect(response.jsonBody.error.details).toEqual([
        { field: 'status', message: expect.any(String) },
      ]);
    });
  });

  describe('GET /parking-requests/{id}', () => {
    it('returns the request', async () => {
      const response = await handlers.getParkingRequest(
        makeRequest({ method: 'GET', id: pending.id }),
        context,
      );
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual(pending);
    });

    it('returns 404 for an unknown id', async () => {
      const response = await handlers.getParkingRequest(
        makeRequest({ method: 'GET', id: 'parking_missing' }),
        context,
      );
      expectError(response, 404, 'NOT_FOUND');
    });
  });

  describe('POST /parking-requests', () => {
    it('returns 201 with the created request and a Location header', async () => {
      const response = await handlers.createParkingRequest(
        makeRequest({ method: 'POST', body: validBody }),
        context,
      );
      expect(response.status).toBe(201);
      expect(response.headers).toEqual({ Location: '/api/parking-requests/parking_id-1' });
      expect(response.jsonBody).toEqual({ ...validBody, id: 'parking_id-1', status: 'pending' });

      const fetched = await handlers.getParkingRequest(
        makeRequest({ method: 'GET', id: 'parking_id-1' }),
        context,
      );
      expect(fetched.jsonBody).toEqual(response.jsonBody);
    });

    it('builds the Location header from the request path', async () => {
      const response = await handlers.createParkingRequest(
        makeRequest({ method: 'POST', path: '/?source=test', body: validBody }),
        context,
      );
      expect(response.headers).toEqual({ Location: '/api/parking-requests/parking_id-1' });
    });

    it.each([
      ['malformed', '{"driverName":'],
      ['empty', ''],
      ['whitespace-only', '  \n'],
    ])('returns 400 for a %s body', async (_label, rawBody) => {
      const response = await handlers.createParkingRequest(
        makeRequest({ method: 'POST', rawBody }),
        context,
      );
      expectError(response, 400, 'VALIDATION_ERROR');
    });

    it('returns 400 listing every invalid field', async () => {
      const response = await handlers.createParkingRequest(
        makeRequest({ method: 'POST', body: { ...validBody, driverName: '', truckType: 'van' } }),
        context,
      );
      expectError(response, 400, 'VALIDATION_ERROR');
      expect(response.jsonBody.error.details.map((d: { field: string }) => d.field)).toEqual([
        'driverName',
        'truckType',
      ]);
    });
  });

  describe('PATCH /parking-requests/{id}/status', () => {
    const patch = (id: string, init: Omit<RequestInit, 'method' | 'id' | 'path'>) =>
      handlers.updateParkingRequestStatus(
        makeRequest({ method: 'PATCH', id, path: '/status', ...init }),
        context,
      );

    it('returns 200 with the updated request', async () => {
      const response = await patch(pending.id, {
        body: { status: 'approved', parkingSpotId: 'C-07' },
      });
      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual({ ...pending, status: 'approved', parkingSpotId: 'C-07' });
    });

    it('returns 409 INVALID_TRANSITION in the standard error shape', async () => {
      const response = await patch(checkedOut.id, { body: { status: 'approved' } });
      expectError(response, 409, 'INVALID_TRANSITION');
      expect(response.jsonBody).toEqual({
        error: {
          code: 'INVALID_TRANSITION',
          message: expect.any(String),
          details: { currentStatus: 'checked_out', allowedTransitions: [] },
        },
      });
    });

    it('returns 400 when approving without a spot', async () => {
      const response = await patch(pending.id, { body: { status: 'approved' } });
      expectError(response, 400, 'VALIDATION_ERROR');
    });

    it('returns 404 for an unknown id', async () => {
      const response = await patch('parking_missing', { body: { status: 'approved' } });
      expectError(response, 404, 'NOT_FOUND');
    });

    it('checks the JSON before looking up the request', async () => {
      const response = await patch('parking_missing', { rawBody: 'not json' });
      expectError(response, 400, 'VALIDATION_ERROR');
    });
  });

  describe('DELETE /parking-requests/{id}', () => {
    it('returns 204 with no body, then GET returns 404', async () => {
      const response = await handlers.deleteParkingRequest(
        makeRequest({ method: 'DELETE', id: approved.id }),
        context,
      );
      expect(response).toEqual({ status: 204 });

      const fetched = await handlers.getParkingRequest(
        makeRequest({ method: 'GET', id: approved.id }),
        context,
      );
      expectError(fetched, 404, 'NOT_FOUND');
    });

    it('returns 404 for an unknown id', async () => {
      const response = await handlers.deleteParkingRequest(
        makeRequest({ method: 'DELETE', id: 'parking_missing' }),
        context,
      );
      expectError(response, 404, 'NOT_FOUND');
    });
  });

  describe('withErrorHandling', () => {
    it('returns a generic 500 and logs unexpected errors without leaking them', async () => {
      const failing = withErrorHandling(async () => {
        throw new Error('database password is hunter2');
      });
      const response = await failing(makeRequest({ method: 'GET' }), context);

      expectError(response, 500, 'INTERNAL_ERROR');
      expect(JSON.stringify(response.jsonBody)).not.toContain('hunter2');
      expect(logged).toHaveLength(1);
      expect(logged[0]?.level).toBe('error');
    });
  });
});
