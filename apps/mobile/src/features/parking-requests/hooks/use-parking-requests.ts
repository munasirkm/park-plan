import type { ParkingStatus } from '@park/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listParkingRequests } from '@/api/parking-requests';
import { parkingRequestKeys } from './query-keys';

export function useParkingRequests(status?: ParkingStatus) {
  return useQuery({
    queryKey: parkingRequestKeys.list(status),
    queryFn: ({ signal }) => listParkingRequests(status, signal),
    placeholderData: keepPreviousData,
  });
}
