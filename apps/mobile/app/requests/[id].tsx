import { useLocalSearchParams } from 'expo-router';
import { RequestDetailScreen } from '@/features/parking-requests';

export default function RequestDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RequestDetailScreen id={id} />;
}
