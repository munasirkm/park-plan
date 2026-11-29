import type { ParkingRequest } from '@park/shared';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { formatDateRange } from '@/utils/format-date';
import { RequestListItem } from './request-list-item';

const request: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'semi',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'checked_in',
  parkingSpotId: 'B-14',
  note: 'Prefers a spot near the exit',
};

describe('RequestListItem', () => {
  it('shows driver, plate, requested time and status', async () => {
    await render(<RequestListItem request={request} onPress={jest.fn()} />);

    for (const text of [
      'Ana Silva',
      'AB-123-CD',
      formatDateRange(request.requestedFrom, request.requestedUntil),
      'Checked in',
    ]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    expect(screen.queryByText('Prefers a spot near the exit')).not.toBeOnTheScreen();
  });

  it('calls onPress with the request id', async () => {
    const onPress = jest.fn();
    await render(<RequestListItem request={request} onPress={onPress} />);

    await userEvent.setup().press(screen.getByRole('button', { name: /Ana Silva/ }));

    expect(onPress).toHaveBeenCalledWith('parking_1');
  });
});
