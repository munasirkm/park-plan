import type { ParkingRequest } from '@park/shared';
import { FlatList, RefreshControl, View } from 'react-native';
import { StateView } from '@/components/state-view';
import { RequestListItem } from '../request-list-item';
import { styles } from './request-list.styles';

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
