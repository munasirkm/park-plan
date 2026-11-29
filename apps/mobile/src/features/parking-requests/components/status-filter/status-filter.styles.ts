import { StyleSheet } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  chips: {
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  labelSelected: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
});
