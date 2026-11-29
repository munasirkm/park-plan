import { useLocalSearchParams } from 'expo-router';
import { RequestDetailScreen } from '@/features/parking-requests/screens/request-detail-screen';

export default function RequestDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RequestDetailScreen id={id} />;
}
