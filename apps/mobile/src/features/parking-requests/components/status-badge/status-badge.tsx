import { PARKING_STATUS_LABELS, type ParkingStatus } from '@park/shared';
import { Text, View } from 'react-native';
import { STATUS_PALETTES, styles } from './status-badge.styles';

export interface StatusBadgeProps {
  status: ParkingStatus;
  size?: 'sm' | 'lg';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const { background, text } = STATUS_PALETTES[status];
  const large = size === 'lg';

  return (
    <View style={[styles.badge, large && styles.badgeLarge, { backgroundColor: background }]}>
      <Text style={[styles.label, large && styles.labelLarge, { color: text }]}>
        {PARKING_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}
