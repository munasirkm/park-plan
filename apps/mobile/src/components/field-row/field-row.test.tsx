import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { FieldRow } from './field-row';

describe('FieldRow', () => {
  it('shows the label and a selectable value', async () => {
    await render(<FieldRow label="Licence plate" value="AB-123-CD" />);

    expect(screen.getByText('Licence plate')).toBeOnTheScreen();
    expect(screen.getByText('AB-123-CD')).toHaveProp('selectable', true);
  });
});
