import { PARKING_STATUS_LABELS, PARKING_STATUSES } from '@park/shared';
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { StatusBadge } from './status-badge';

const fontSizeOf = (text: string) =>
  StyleSheet.flatten(screen.getByText(text).props.style).fontSize as number;

describe('StatusBadge', () => {
  it.each(PARKING_STATUSES)('shows the label for %s', async (status) => {
    await render(<StatusBadge status={status} />);

    expect(screen.getByText(PARKING_STATUS_LABELS[status])).toBeOnTheScreen();
  });

  it('uses larger text for the lg size', async () => {
    const { rerender } = await render(<StatusBadge status="approved" />);
    const small = fontSizeOf('Approved');

    await rerender(<StatusBadge status="approved" size="lg" />);
    const large = fontSizeOf('Approved');

    expect(large).toBeGreaterThan(small);
  });
});
