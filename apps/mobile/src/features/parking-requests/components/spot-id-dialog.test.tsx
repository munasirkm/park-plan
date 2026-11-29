import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { SpotIdDialog } from './spot-id-dialog';

const renderDialog = async ({ visible = true, submitting = false } = {}) => {
  const onSubmit = jest.fn();
  const onCancel = jest.fn();
  await render(
    <SpotIdDialog
      visible={visible}
      submitting={submitting}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />,
  );
  return { onSubmit, onCancel };
};

const spotInput = () => screen.getByLabelText('Parking spot ID');
const submitButton = () => screen.getByRole('button', { name: 'Submit' });

describe('SpotIdDialog', () => {
  it('keeps Submit disabled while the spot is blank', async () => {
    const { onSubmit } = await renderDialog();
    const user = userEvent.setup();

    expect(submitButton()).toBeDisabled();
    await user.type(spotInput(), '   ');
    expect(submitButton()).toBeDisabled();

    await user.press(submitButton());
    await fireEvent(spotInput(), 'submitEditing');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the trimmed spot from the Submit button', async () => {
    const { onSubmit } = await renderDialog();
    const user = userEvent.setup();

    await user.type(spotInput(), ' B-14 ');
    await user.press(submitButton());

    expect(onSubmit).toHaveBeenCalledWith('B-14');
  });

  it('submits with the keyboard', async () => {
    const { onSubmit } = await renderDialog();

    await userEvent.setup().type(spotInput(), 'C-07');
    await fireEvent(spotInput(), 'submitEditing');

    expect(onSubmit).toHaveBeenCalledWith('C-07');
  });

  it('disables both buttons while submitting', async () => {
    await renderDialog({ submitting: true });

    expect(submitButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('calls onCancel', async () => {
    const { onCancel } = await renderDialog();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalled();
  });

  it('renders nothing when hidden', async () => {
    await renderDialog({ visible: false });

    expect(screen.queryByLabelText('Parking spot ID')).not.toBeOnTheScreen();
  });
});
