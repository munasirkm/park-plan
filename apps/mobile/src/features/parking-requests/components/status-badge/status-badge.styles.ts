import type { ParkingStatus } from '@park/shared';
import { StyleSheet } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

export const STATUS_PALETTES: Record<ParkingStatus, { background: string; text: string }> = {
  pending: { background: '#fef3c7', text: '#92400e' },
  approved: { background: '#dbeafe', text: '#1e40af' },
  checked_in: { background: colors.successBackground, text: colors.successText },
  rejected: { background: colors.errorBackground, text: colors.errorText },
  checked_out: { background: '#e5e7eb', text: '#374151' },
};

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
