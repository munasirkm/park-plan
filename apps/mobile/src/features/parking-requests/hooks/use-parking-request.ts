import { useQuery } from '@tanstack/react-query';
import { getParkingRequest } from '@/api/parking-requests';
import { parkingRequestKeys } from './query-keys';

export function useParkingRequest(id: string) {
  return useQuery({
    queryKey: parkingRequestKeys.detail(id),
    queryFn: ({ signal }) => getParkingRequest(id, signal),
  });
}
