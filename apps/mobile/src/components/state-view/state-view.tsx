import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from '@/components/button';
import { colors } from '@/theme/tokens';
import { styles } from './state-view.styles';

export interface StateViewProps {
  variant: 'loading' | 'empty' | 'error';
  message?: string;
  onRetry?: () => void;
  children?: ReactNode;
}

export function StateView({ variant, message, onRetry, children }: StateViewProps) {
  const messageProps = variant === 'error' ? ({ role: 'alert' } as const) : {};

  return (
    <View style={styles.container}>
      {variant === 'loading' && (
        <ActivityIndicator size="large" color={colors.primary} aria-label="Loading" />
      )}
      {message !== undefined && (
        <Text {...messageProps} style={styles.message}>
          {message}
        </Text>
      )}
      {variant === 'error' && onRetry && <Button label="Retry" onPress={onRetry} />}
      {children}
    </View>
  );
}
