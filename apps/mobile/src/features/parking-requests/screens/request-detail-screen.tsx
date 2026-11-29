import { PARKING_STATUS_LABELS, TRUCK_TYPE_LABELS } from '@park/shared';
import { Stack } from 'expo-router';
import { ActivityIndicator, Button, StyleSheet, Text, View } from 'react-native';
import { toUserMessage } from '@/api/errors';
import { formatDateRange } from '@/lib/format-date';
import { useParkingRequest } from '../hooks/use-parking-request';

export interface RequestDetailScreenProps {
  id: string;
}

export function RequestDetailScreen({ id }: RequestDetailScreenProps) {
  const { data, error, isPending, refetch } = useParkingRequest(id);

  if (isPending) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.centered}>
        <Text>{toUserMessage(error)}</Text>
        <Button title="Retry" onPress={() => void refetch()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: data.licensePlate }} />
      <Text style={styles.title}>{data.driverName}</Text>
      <Text>{TRUCK_TYPE_LABELS[data.truckType]}</Text>
      <Text>{formatDateRange(data.requestedFrom, data.requestedUntil)}</Text>
      <Text>{PARKING_STATUS_LABELS[data.status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 },
  container: { padding: 16, gap: 8 },
  title: { fontSize: 18, fontWeight: '600' },
});
