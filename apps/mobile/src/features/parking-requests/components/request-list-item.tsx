import type { ParkingRequest } from '@park/shared';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateRange } from '@/lib/format-date';
import { colors, fontSize, spacing } from '@/theme/tokens';
import { StatusBadge } from './status-badge';

export interface RequestListItemProps {
  request: ParkingRequest;
  onPress: (id: string) => void;
}

export const RequestListItem = memo(function RequestListItem({
  request,
  onPress,
}: RequestListItemProps) {
  return (
    <Pressable
      role="button"
      onPress={() => onPress(request.id)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.driver}>{request.driverName}</Text>
        <Text style={styles.plate}>{request.licensePlate}</Text>
        <Text style={styles.time}>
          {formatDateRange(request.requestedFrom, request.requestedUntil)}
        </Text>
      </View>
      <StatusBadge status={request.status} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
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
