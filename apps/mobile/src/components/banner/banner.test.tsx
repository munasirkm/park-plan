import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Banner, SUCCESS_BANNER_MS } from './banner';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Banner', () => {
  it(`hides a success message after ${SUCCESS_BANNER_MS} ms`, async () => {
    const onDismiss = jest.fn();
    await render(<Banner kind="success" message="Request approved." onDismiss={onDismiss} />);

    await act(() => jest.advanceTimersByTime(SUCCESS_BANNER_MS - 1));
    expect(onDismiss).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps an error message until it is dismissed', async () => {
    const onDismiss = jest.fn();
    await render(<Banner kind="error" message="Can't reach the server." onDismiss={onDismiss} />);

    await act(() => jest.advanceTimersByTime(SUCCESS_BANNER_MS * 10));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/Can't reach the server\./);

    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
