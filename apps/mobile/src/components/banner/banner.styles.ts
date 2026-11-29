import { StyleSheet } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

export const PALETTES = {
  success: { background: colors.successBackground, text: colors.successText },
  error: { background: colors.errorBackground, text: colors.errorText },
};

export const styles = StyleSheet.create({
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
