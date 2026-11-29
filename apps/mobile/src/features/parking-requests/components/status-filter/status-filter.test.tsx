import { PARKING_STATUS_LABELS, PARKING_STATUSES } from '@park/shared';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { StatusFilter } from './status-filter';

describe('StatusFilter', () => {
  it('selects All by default', async () => {
    await render(<StatusFilter onChange={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'All' })).toBeSelected();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
  });

  it('shows All plus one chip per status', async () => {
    await render(<StatusFilter onChange={jest.fn()} />);

    expect(screen.getAllByRole('button')).toHaveLength(PARKING_STATUSES.length + 1);
  });

  it.each(PARKING_STATUSES)('calls onChange with %s when its chip is pressed', async (status) => {
    const onChange = jest.fn();
    await render(<StatusFilter onChange={onChange} />);

    await userEvent
      .setup()
      .press(screen.getByRole('button', { name: PARKING_STATUS_LABELS[status] }));

    expect(onChange).toHaveBeenCalledWith(status);
  });

  it('calls onChange with undefined when All is pressed', async () => {
    const onChange = jest.fn();
    await render(<StatusFilter value="approved" onChange={onChange} />);

    await userEvent.setup().press(screen.getByRole('button', { name: 'All' }));

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('marks only the chosen chip as selected', async () => {
    await render(<StatusFilter value="checked_in" onChange={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Checked in' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'All' })).not.toBeSelected();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
  });
});
