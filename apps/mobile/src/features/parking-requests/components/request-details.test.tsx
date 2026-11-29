import type { ParkingRequest } from '@park/shared';
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { RequestDetails } from './request-details';

const pending: ParkingRequest = {
  id: 'parking_1',
  driverName: 'Ana Silva',
  licensePlate: 'AB-123-CD',
  truckType: 'tanker',
  requestedFrom: '2026-11-29T18:00:00.000Z',
  requestedUntil: '2026-11-30T06:00:00.000Z',
  status: 'pending',
};

const approved: ParkingRequest = {
  ...pending,
  status: 'approved',
  parkingSpotId: 'T-02',
  note: 'Carrying diesel; tanker bay only',
};

describe('RequestDetails', () => {
  it('shows every field, including the note', async () => {
    await render(<RequestDetails request={approved} />);

    for (const text of [
      'parking_1',
      'Ana Silva',
      'AB-123-CD',
      'Tanker',
      'T-02',
      'Carrying diesel; tanker bay only',
      'Requested from',
      'Requested until',
    ]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });

  it('explains a missing spot and note', async () => {
    await render(<RequestDetails request={pending} />);

    expect(screen.getByText('Not assigned')).toBeOnTheScreen();
    expect(screen.getByText('No note')).toBeOnTheScreen();
  });
});
