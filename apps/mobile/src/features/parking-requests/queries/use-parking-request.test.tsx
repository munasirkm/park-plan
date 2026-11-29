import type { ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
import { ApiError, parkingRequestsApi } from '@/api';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/test-query-client';
import { parkingRequestKeys } from './query-keys';
import { useParkingRequest } from './use-parking-request';

const getMock = jest.spyOn(parkingRequestsApi, 'get');

const request: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'tanker',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'pending',
};

async function renderUseParkingRequest(id: string) {
  const queryClient = createTestQueryClient();
  const { result } = await renderHook(() => useParkingRequest(id), {
    wrapper: createQueryClientWrapper(queryClient),
  });
  return { result, queryClient };
}

beforeEach(() => {
  getMock.mockReset().mockRejectedValue(new Error('get was not stubbed'));
});

describe('useParkingRequest', () => {
  it('fetches the request by id and caches it under its detail key', async () => {
    getMock.mockResolvedValue(request);
    const { result, queryClient } = await renderUseParkingRequest('parking_1');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getMock).toHaveBeenCalledWith('parking_1', { signal: expect.any(AbortSignal) });
    expect(result.current.data).toEqual(request);
    expect(queryClient.getQueryData(parkingRequestKeys.detail('parking_1'))).toEqual(request);
  });

  it('exposes the API error when the request does not exist', async () => {
    const notFound = new ApiError('NOT_FOUND', 'Parking request parking_9 was not found', 404);
    getMock.mockRejectedValue(notFound);
    const { result } = await renderUseParkingRequest('parking_9');

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(notFound);
    expect(result.current.data).toBeUndefined();
  });
});
