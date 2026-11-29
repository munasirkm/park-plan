import type { ParkingRequest } from '@park/shared';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { StateView } from '@/components/state-view';
import { colors, radius } from '@/theme/tokens';
import { RequestListItem } from './request-list-item';

export interface RequestListProps {
  requests: ParkingRequest[];
  onSelect: (id: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  emptyMessage?: string;
}

export function RequestList({
  requests,
  onSelect,
  refreshing,
  onRefresh,
  emptyMessage = 'No parking requests',
}: RequestListProps) {
  return (
    <FlatList
      data={requests}
      keyExtractor={(request) => request.id}
      renderItem={({ item }) => <RequestListItem request={item} onPress={onSelect} />}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={<StateView variant="empty" message={emptyMessage} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      style={styles.list}
      contentContainerStyle={requests.length === 0 ? styles.emptyContent : styles.content}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    overflow: 'hidden',
    borderRadius: radius.md,
  },
  emptyContent: {
    flexGrow: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});
