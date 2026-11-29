import { PARKING_STATUS_LABELS, type ParkingStatus } from '@park/shared';
import { StyleSheet, Text, View } from 'react-native';
import { fontSize, radius, spacing, statusColors } from '@/theme/tokens';

export interface StatusBadgeProps {
  status: ParkingStatus;
  size?: 'sm' | 'lg';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const { background, text } = statusColors[status];
  const large = size === 'lg';

  return (
    <View style={[styles.badge, large && styles.badgeLarge, { backgroundColor: background }]}>
      <Text style={[styles.label, large && styles.labelLarge, { color: text }]}>
        {PARKING_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
