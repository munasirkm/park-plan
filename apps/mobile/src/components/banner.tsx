import { useEffect, useEffectEvent } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

export const SUCCESS_BANNER_MS = 4000;

export interface BannerProps {
  kind: 'success' | 'error';
  message: string;
  onDismiss: () => void;
}

const PALETTES = {
  success: { background: colors.successBackground, text: colors.successText },
  error: { background: colors.errorBackground, text: colors.errorText },
};

export function Banner({ kind, message, onDismiss }: BannerProps) {
  const dismiss = useEffectEvent(onDismiss);
  const palette = PALETTES[kind];

  useEffect(() => {
    if (kind !== 'success') {
      return;
    }
    const timer = setTimeout(() => dismiss(), SUCCESS_BANNER_MS);
    return () => clearTimeout(timer);
  }, [kind, message]);

  return (
    <View aria-live="polite" style={[styles.banner, { backgroundColor: palette.background }]}>
      <Text role="alert" style={[styles.message, { color: palette.text }]}>
        {message}
      </Text>
      <Pressable role="button" aria-label="Dismiss" hitSlop={spacing.md} onPress={onDismiss}>
        <Text style={[styles.dismiss, { color: palette.text }]}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  message: {
    flex: 1,
    fontSize: fontSize.md,
  },
  dismiss: {
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
});
