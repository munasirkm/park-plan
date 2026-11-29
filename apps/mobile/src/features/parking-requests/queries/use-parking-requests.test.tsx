import type { ParkingRequest, ParkingStatus } from '@park/shared';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
import { parkingRequestsApi } from '@/api';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/test-query-client';
import { parkingRequestKeys } from './query-keys';
import { useParkingRequests } from './use-parking-requests';

const listMock = jest.spyOn(parkingRequestsApi, 'list');

const pending: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'pending',
};

const approved: ParkingRequest = {
  ...pending,
  id: 'parking_2',
  status: 'approved',
  parkingSpotId: 'B-14',
};

async function renderUseParkingRequests(initialStatus?: ParkingStatus) {
  const queryClient = createTestQueryClient();
  const hook = await renderHook(
    ({ status }: { status?: ParkingStatus | undefined }) => useParkingRequests(status),
    { initialProps: { status: initialStatus }, wrapper: createQueryClientWrapper(queryClient) },
  );
  return { ...hook, queryClient };
}

beforeEach(() => {
  listMock.mockReset().mockRejectedValue(new Error('list was not stubbed'));
});

describe('useParkingRequests', () => {
  it('fetches the requests for a status and caches them under that status', async () => {
    listMock.mockResolvedValue([pending]);
    const { result, queryClient } = await renderUseParkingRequests('pending');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(listMock).toHaveBeenCalledWith(
      { status: 'pending' },
      { signal: expect.any(AbortSignal) },
    );
    expect(result.current.data).toEqual([pending]);
    expect(queryClient.getQueryData(parkingRequestKeys.list('pending'))).toEqual([pending]);
  });

  it('fetches every request when no status is given', async () => {
    listMock.mockResolvedValue([pending, approved]);
    const { result, queryClient } = await renderUseParkingRequests();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(listMock).toHaveBeenCalledWith(
      { status: undefined },
      { signal: expect.any(AbortSignal) },
    );
    expect(queryClient.getQueryData(parkingRequestKeys.list())).toEqual([pending, approved]);
  });

  it('keeps showing the previous list while a new filter loads', async () => {
    let resolveApproved: (requests: ParkingRequest[]) => void = () => {};
    listMock
      .mockResolvedValueOnce([pending, approved])
      .mockReturnValueOnce(new Promise((resolve) => (resolveApproved = resolve)));
    const { result, rerender } = await renderUseParkingRequests();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await rerender({ status: 'approved' });

    expect(result.current.data).toEqual([pending, approved]);
    expect(result.current.isPlaceholderData).toBe(true);

    resolveApproved([approved]);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data).toEqual([approved]);
  });
});
