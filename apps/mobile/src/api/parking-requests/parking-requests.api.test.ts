import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { HttpClient } from '../http/http-client';
import { createParkingRequestsApi } from './parking-requests.api';

const requestMock = jest.fn<(path: string, options?: unknown) => Promise<unknown>>();
const api = createParkingRequestsApi({ request: requestMock as HttpClient['request'] });

beforeEach(() => {
  requestMock.mockReset().mockResolvedValue(undefined);
});

describe('createParkingRequestsApi', () => {
  it('lists every request when no status is given', async () => {
    await api.list();
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests', {
      query: { status: undefined },
      schema: expect.anything(),
      signal: undefined,
    });
  });

  it('passes the status filter as a query parameter', async () => {
    const signal = new AbortController().signal;
    await api.list({ status: 'checked_in' }, { signal });
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests', {
      query: { status: 'checked_in' },
      schema: expect.anything(),
      signal,
    });
  });

  it('gets one request by its encoded id', async () => {
    await api.get('parking_a/b');
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests/parking_a%2Fb', {
      schema: expect.anything(),
      signal: undefined,
    });
  });

  it('sends a status change as a PATCH', async () => {
    await api.updateStatus('parking_1', { status: 'approved', parkingSpotId: 'B-14' });
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests/parking_1/status', {
      method: 'PATCH',
      body: { status: 'approved', parkingSpotId: 'B-14' },
      schema: expect.anything(),
      signal: undefined,
    });
  });
});
