import type { ParkingStatus } from '@park/shared';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { StatusActions } from './status-actions';

const EXPECTED_BUTTONS: [ParkingStatus, string[]][] = [
  ['pending', ['Approve', 'Reject']],
  ['approved', ['Check in']],
  ['checked_in', ['Check out']],
  ['rejected', []],
  ['checked_out', []],
];

describe('StatusActions', () => {
  it.each(EXPECTED_BUTTONS)(
    'renders exactly the allowed buttons for %s: %j',
    async (status, labels) => {
      await render(<StatusActions status={status} onAction={jest.fn()} />);

      for (const label of labels) {
        expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
      }
      expect(screen.queryAllByRole('button')).toHaveLength(labels.length);
    },
  );

  it('calls onAction with the target status', async () => {
    const onAction = jest.fn();
    await render(<StatusActions status="pending" onAction={onAction} />);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Reject' }));

    expect(onAction).toHaveBeenCalledWith('rejected');
  });

  it('disables every button while an update runs', async () => {
    const onAction = jest.fn();
    await render(<StatusActions status="pending" onAction={onAction} disabled />);

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
    await userEvent.setup().press(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).not.toHaveBeenCalled();
  });
});
