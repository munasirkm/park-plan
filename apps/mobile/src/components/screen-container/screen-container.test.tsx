import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ScreenContainer } from './screen-container';

describe('ScreenContainer', () => {
  it('renders its children', async () => {
    await render(
      <ScreenContainer>
        <Text>Screen content</Text>
      </ScreenContainer>,
    );

    expect(screen.getByText('Screen content')).toBeOnTheScreen();
  });
});
