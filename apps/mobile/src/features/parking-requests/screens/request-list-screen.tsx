import { PARKING_STATUS_LABELS } from '@park/shared';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Button,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { toUserMessage } from '@/api/errors';
import { formatDateRange } from '@/lib/format-date';
import { useParkingRequests } from '../hooks/use-parking-requests';

export function RequestListScreen() {
  const { data, error, isPending, refetch } = useParkingRequests();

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
    <FlatList
      data={data}
      keyExtractor={(request) => request.id}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          style={styles.row}
          onPress={() => router.push({ pathname: '/requests/[id]', params: { id: item.id } })}
        >
          <Text style={styles.title}>
            {item.driverName} · {item.licensePlate}
          </Text>
          <Text>
            {formatDateRange(item.requestedFrom, item.requestedUntil)} ·{' '}
            {PARKING_STATUS_LABELS[item.status]}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 },
  row: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ccc' },
  title: { fontWeight: '600', marginBottom: 4 },
});
