import { StyleSheet } from 'react-native';
import { fontSize, radius, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.pill,
  },
  badgeLarge: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  labelLarge: {
    fontSize: fontSize.xl,
    fontWeight: '700',
  },
});
