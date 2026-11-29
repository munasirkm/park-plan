import { useQuery } from '@tanstack/react-query';
import { parkingRequestsApi } from '@/api';
import { parkingRequestKeys } from './query-keys';

export function useParkingRequest(id: string) {
  return useQuery({
    queryKey: parkingRequestKeys.detail(id),
    queryFn: ({ signal }) => parkingRequestsApi.get(id, { signal }),
  });
}
