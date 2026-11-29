import type { ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiError } from '@/api/errors';
import { updateParkingRequestStatus } from '@/api/parking-requests';
import { parkingRequestKeys } from './query-keys';
import { useUpdateStatus } from './use-update-status';

jest.mock('@/api/parking-requests', () => ({ updateParkingRequestStatus: jest.fn() }));

const updateMock = jest.mocked(updateParkingRequestStatus);

const approved: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'approved',
  parkingSpotId: 'B-14',
};

async function renderUseUpdateStatus() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = await renderHook(() => useUpdateStatus(), { wrapper });
  return { result, queryClient, invalidate };
}

beforeEach(() => {
  updateMock.mockReset();
});

describe('useUpdateStatus', () => {
  it('caches the updated request and invalidates every list on success', async () => {
    updateMock.mockResolvedValue(approved);
    const { result, queryClient, invalidate } = await renderUseUpdateStatus();

    await act(() => {
      result.current.mutate({
        id: 'parking_1',
        input: { status: 'approved', parkingSpotId: 'B-14' },
      });
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(updateMock).toHaveBeenCalledWith('parking_1', {
      status: 'approved',
      parkingSpotId: 'B-14',
    });
    expect(queryClient.getQueryData(parkingRequestKeys.detail('parking_1'))).toEqual(approved);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: parkingRequestKeys.lists() });
  });

  it.each(['INVALID_TRANSITION', 'NOT_FOUND'] as const)(
    'invalidates the detail and lists on %s',
    async (code) => {
      updateMock.mockRejectedValue(new ApiError(code, 'Changed', code === 'NOT_FOUND' ? 404 : 409));
      const { result, invalidate } = await renderUseUpdateStatus();

      await act(() => {
        result.current.mutate({ id: 'parking_1', input: { status: 'rejected' } });
      });
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(invalidate).toHaveBeenCalledWith({ queryKey: parkingRequestKeys.detail('parking_1') });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: parkingRequestKeys.lists() });
    },
  );

  it('leaves the cache alone on a validation error', async () => {
    updateMock.mockRejectedValue(new ApiError('VALIDATION_ERROR', 'Spot required', 400));
    const { result, invalidate } = await renderUseUpdateStatus();

    await act(() => {
      result.current.mutate({ id: 'parking_1', input: { status: 'approved' } });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(invalidate).not.toHaveBeenCalled();
  });
});
