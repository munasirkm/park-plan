import type { ParkingRequest } from '@park/shared';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { RequestList } from './request-list';

const requests: ParkingRequest[] = [
  {
    id: 'parking_1',
    driverName: 'Ana Silva',
    licensePlate: 'AB-123-CD',
    truckType: 'semi',
    requestedFrom: '2026-11-29T18:00:00.000Z',
    requestedUntil: '2026-11-30T06:00:00.000Z',
    status: 'pending',
    note: 'Prefers a spot near the exit',
  },
  {
    id: 'parking_2',
    driverName: 'Maria Rossi',
    licensePlate: 'FG-552-HK',
    truckType: 'tanker',
    requestedFrom: '2026-11-29T20:00:00.000Z',
    requestedUntil: '2026-11-30T08:00:00.000Z',
    status: 'approved',
    parkingSpotId: 'T-02',
  },
];

const renderList = (items: ParkingRequest[], onSelect = jest.fn()) =>
  render(
    <RequestList
      requests={items}
      onSelect={onSelect}
      refreshing={false}
      onRefresh={jest.fn()}
      emptyMessage="No approved requests"
    />,
  );

describe('RequestList', () => {
  it('shows driver, plate and status for each request, but not the note', async () => {
    await renderList(requests);

    for (const text of ['Ana Silva', 'AB-123-CD', 'Pending', 'Maria Rossi', 'FG-552-HK']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    expect(screen.getByText('Approved')).toBeOnTheScreen();
    expect(screen.queryByText('Prefers a spot near the exit')).not.toBeOnTheScreen();
    expect(screen.queryByText('No approved requests')).not.toBeOnTheScreen();
  });

  it('shows the empty state for an empty list', async () => {
    await renderList([]);

    expect(screen.getByText('No approved requests')).toBeOnTheScreen();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('calls onSelect with the id when a row is pressed', async () => {
    const onSelect = jest.fn();
    await renderList(requests, onSelect);

    await userEvent.setup().press(screen.getByRole('button', { name: /Maria Rossi/ }));

    expect(onSelect).toHaveBeenCalledWith('parking_2');
  });
});
