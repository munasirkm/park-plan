import { StyleSheet } from 'react-native';
import { colors, fontSize, MIN_TOUCH_SIZE, radius, spacing } from '@/theme/tokens';
import type { ButtonVariant } from './button';

export const PALETTES: Record<ButtonVariant, { background: string; border: string; text: string }> =
  {
    primary: { background: colors.primary, border: colors.primary, text: colors.onPrimary },
    secondary: { background: colors.surface, border: colors.border, text: colors.primary },
    danger: { background: colors.danger, border: colors.danger, text: colors.onDanger },
  };

export const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  inactive: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
