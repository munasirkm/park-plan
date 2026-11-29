import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';
import { StateView } from './state-view';

describe('StateView', () => {
  it('shows a spinner while loading', async () => {
    await render(<StateView variant="loading" />);

    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('announces an error and retries on request', async () => {
    const onRetry = jest.fn();
    await render(<StateView variant="error" message="Can't reach the server." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    await userEvent.setup().press(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('hides Retry for an error without onRetry', async () => {
    await render(<StateView variant="error" message="Something went wrong." />);

    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeOnTheScreen();
  });

  it('shows an empty message without alerting or offering Retry', async () => {
    await render(
      <StateView variant="empty" message="No parking requests" onRetry={jest.fn()}>
        <Text>Extra action</Text>
      </StateView>,
    );

    expect(screen.getByText('No parking requests')).toBeOnTheScreen();
    expect(screen.getByText('Extra action')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeOnTheScreen();
    expect(screen.queryByLabelText('Loading')).not.toBeOnTheScreen();
  });
});
