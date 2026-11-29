import { StyleSheet } from 'react-native';
import { colors, fontSize, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
  driver: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
  plate: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  time: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
});
