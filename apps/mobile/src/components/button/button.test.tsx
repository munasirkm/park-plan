import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Button } from './button';

const button = () => screen.getByRole('button', { name: 'Save' });

describe('Button', () => {
  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);

    await userEvent.setup().press(button());

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled />);

    expect(button()).toBeDisabled();
    await userEvent.setup().press(button());
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is busy and ignores presses while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} loading />);

    expect(button()).toBeBusy();
    expect(button()).toBeDisabled();
    await userEvent.setup().press(button());
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is neither busy nor disabled by default', async () => {
    await render(<Button label="Save" onPress={jest.fn()} />);

    expect(button()).not.toBeBusy();
    expect(button()).toBeEnabled();
  });
});
