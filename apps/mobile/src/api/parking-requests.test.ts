import { describe, expect, it, jest } from '@jest/globals';
import { request } from './client';
import {
  getParkingRequest,
  listParkingRequests,
  updateParkingRequestStatus,
} from './parking-requests';

jest.mock('./client', () => ({ request: jest.fn(async () => undefined) }));

const requestMock = jest.mocked(request);

describe('parking request endpoints', () => {
  it('lists every request when no status is given', async () => {
    await listParkingRequests();
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests', { signal: undefined });
  });

  it('adds ?status= when a status is given', async () => {
    const signal = new AbortController().signal;
    await listParkingRequests('checked_in', signal);
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests?status=checked_in', { signal });
  });

  it('gets one request by its encoded id', async () => {
    await getParkingRequest('parking_a/b');
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests/parking_a%2Fb', {
      signal: undefined,
    });
  });

  it('sends a status change as a PATCH', async () => {
    await updateParkingRequestStatus('parking_1', { status: 'approved', parkingSpotId: 'B-14' });
    expect(requestMock).toHaveBeenLastCalledWith('parking-requests/parking_1/status', {
      method: 'PATCH',
      body: { status: 'approved', parkingSpotId: 'B-14' },
    });
  });
});
