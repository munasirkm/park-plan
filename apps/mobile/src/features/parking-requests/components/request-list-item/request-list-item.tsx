import type { ParkingRequest } from '@park/shared';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatDateRange } from '@/utils/format-date';
import { StatusBadge } from '../status-badge';
import { styles } from './request-list-item.styles';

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
