import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '@/theme/tokens';
import { Button } from './button';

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  message: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    textAlign: 'center',
  },
});
