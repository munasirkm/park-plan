import {
  HttpRequest,
  InvocationContext,
  type HttpResponseInit,
  type LogLevel,
} from '@azure/functions';
import { isApiErrorBody, type ErrorCode, type ParkingRequest } from '@park/shared';
import { expect } from 'vitest';
import { createParkingRequestHandlers } from '../../src/handlers/parking-request-handler/parking-request-handlers';
import { InMemoryParkingRequestRepository } from '../../src/repositories/parking-request-repository/in-memory-parking-request-repository';
import { ParkingRequestService } from '../../src/services/parking-request-service/parking-request-service';

const BASE_URL = 'http://localhost:7071/api/parking-requests';

interface TestRequestInit {
  method: string;
  id?: string;
  path?: string;
  body?: string;
}

export const makeRequest = ({ method, id, path = '', body = '' }: TestRequestInit): HttpRequest =>
  new HttpRequest({
    method,
    url: `${BASE_URL}${id === undefined ? '' : `/${id}`}${path}`,
    params: id === undefined ? {} : { id },
    body: { string: body },
  });

export function createTestApi(records: readonly ParkingRequest[] = []) {
  let counter = 0;
  const service = new ParkingRequestService(
    new InMemoryParkingRequestRepository(records),
    () => `id-${++counter}`,
  );
  const handlers = createParkingRequestHandlers(service);
  const logs: { level: LogLevel; args: unknown[] }[] = [];
  const context = new InvocationContext({
    functionName: 'test',
    logHandler: (level, ...args) => logs.push({ level, args }),
  });

  const createRaw = (body: string, path = '') =>
    handlers.createParkingRequest(makeRequest({ method: 'POST', path, body }), context);
  const updateStatusRaw = (id: string, body: string) =>
    handlers.updateParkingRequestStatus(
      makeRequest({ method: 'PATCH', id, path: '/status', body }),
      context,
    );

  return {
    context,
    logs,
    list: (query = '') =>
      handlers.listParkingRequests(makeRequest({ method: 'GET', path: query }), context),
    get: (id: string) => handlers.getParkingRequest(makeRequest({ method: 'GET', id }), context),
    create: (body: unknown, path = '') => createRaw(JSON.stringify(body), path),
    createRaw,
    updateStatus: (id: string, body: unknown) => updateStatusRaw(id, JSON.stringify(body)),
    updateStatusRaw,
    remove: (id: string) =>
      handlers.deleteParkingRequest(makeRequest({ method: 'DELETE', id }), context),
  };
}

export type TestApi = ReturnType<typeof createTestApi>;

export function expectApiError(
  response: HttpResponseInit,
  status: number,
  code: ErrorCode,
  fields?: string[],
): void {
  expect(response.status).toBe(status);
  expect(isApiErrorBody(response.jsonBody)).toBe(true);
  expect(response.jsonBody.error.code).toBe(code);
  if (fields) {
    const reported = (response.jsonBody.error.details as { field: string }[]).map((d) => d.field);
    expect(reported).toEqual(fields);
  }
}
