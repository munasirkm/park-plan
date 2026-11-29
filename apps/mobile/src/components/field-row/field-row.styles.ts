import { StyleSheet } from 'react-native';
import { colors, fontSize, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  row: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  value: {
    color: colors.text,
    fontSize: fontSize.md,
  },
});
