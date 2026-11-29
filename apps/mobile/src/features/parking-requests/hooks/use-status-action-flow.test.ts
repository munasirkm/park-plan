import type { ParkingRequest } from '@park/shared';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import { updateParkingRequestStatus } from '@/api/parking-requests';
import { confirm } from '@/lib/confirm';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/query-client';
import { useStatusActionFlow } from './use-status-action-flow';

jest.mock('@/lib/confirm', () => ({ confirm: jest.fn() }));
jest.mock('@/api/parking-requests', () => ({ updateParkingRequestStatus: jest.fn() }));

const confirmMock = jest.mocked(confirm);
const updateMock = jest.mocked(updateParkingRequestStatus);

const pending: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'pending',
};

const renderFlow = async (request: ParkingRequest = pending) => {
  const { result } = await renderHook(() => useStatusActionFlow(request), {
    wrapper: createQueryClientWrapper(createTestQueryClient()),
  });
  return result;
};

beforeEach(() => {
  confirmMock.mockReset();
  updateMock.mockReset();
});

describe('useStatusActionFlow', () => {
  it('sends no update when the confirmation is cancelled', async () => {
    confirmMock.mockResolvedValue(false);
    const result = await renderFlow();

    await act(() => result.current.start('rejected'));

    expect(confirmMock).toHaveBeenCalledWith(
      expect.objectContaining({ confirmLabel: 'Reject', destructive: true }),
    );
    expect(updateMock).not.toHaveBeenCalled();
    expect(result.current.feedback).toBeNull();
  });

  it('sends the update after the confirmation is accepted', async () => {
    confirmMock.mockResolvedValue(true);
    updateMock.mockResolvedValue({ ...pending, status: 'rejected' });
    const result = await renderFlow();

    await act(() => result.current.start('rejected'));

    expect(updateMock).toHaveBeenCalledWith('parking_1', { status: 'rejected' });
    await waitFor(() =>
      expect(result.current.feedback).toEqual({ kind: 'success', message: 'Request rejected.' }),
    );
  });

  it('opens the spot dialog instead of sending an update when approving', async () => {
    const result = await renderFlow();

    await act(() => result.current.start('approved'));

    expect(result.current.isSpotDialogOpen).toBe(true);
    expect(confirmMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('sends no update when approving without a spot', async () => {
    const result = await renderFlow();

    await act(() => result.current.start('approved'));
    await act(() => result.current.submitSpot('   '));

    expect(updateMock).not.toHaveBeenCalled();
    expect(result.current.isSpotDialogOpen).toBe(true);
  });

  it('approves with the trimmed spot, then closes the dialog', async () => {
    updateMock.mockResolvedValue({ ...pending, status: 'approved', parkingSpotId: 'B-14' });
    const result = await renderFlow();

    await act(() => result.current.start('approved'));
    await act(() => result.current.submitSpot(' B-14 '));

    expect(updateMock).toHaveBeenCalledWith('parking_1', {
      status: 'approved',
      parkingSpotId: 'B-14',
    });
    expect(result.current.isSpotDialogOpen).toBe(false);
    expect(result.current.feedback).toEqual({ kind: 'success', message: 'Request approved.' });
  });

  it('checks in straight away, without a confirmation', async () => {
    const approved: ParkingRequest = { ...pending, status: 'approved', parkingSpotId: 'B-14' };
    updateMock.mockResolvedValue({ ...approved, status: 'checked_in' });
    const result = await renderFlow(approved);

    await act(() => result.current.start('checked_in'));

    expect(confirmMock).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith('parking_1', { status: 'checked_in' });
  });

  it('reports a failed update with a readable message', async () => {
    const approved: ParkingRequest = { ...pending, status: 'approved', parkingSpotId: 'B-14' };
    updateMock.mockRejectedValue(
      new ApiError('INVALID_TRANSITION', 'Cannot change status', 409, {
        currentStatus: 'checked_in',
        allowedTransitions: ['checked_out'],
      }),
    );
    const result = await renderFlow(approved);

    await act(() => result.current.start('checked_in'));

    expect(result.current.feedback).toEqual({
      kind: 'error',
      message: "This request has changed. It's now checked in.",
    });
  });

  it('closes the dialog on cancel and clears feedback on dismiss', async () => {
    confirmMock.mockResolvedValue(true);
    updateMock.mockResolvedValue({ ...pending, status: 'rejected' });
    const result = await renderFlow();

    await act(() => result.current.start('approved'));
    await act(() => result.current.cancel());
    expect(result.current.isSpotDialogOpen).toBe(false);

    await act(() => result.current.start('rejected'));
    await waitFor(() => expect(result.current.feedback).not.toBeNull());
    await act(() => result.current.dismissFeedback());
    expect(result.current.feedback).toBeNull();
  });
});
