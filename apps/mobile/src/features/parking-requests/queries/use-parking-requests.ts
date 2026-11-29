import type { ParkingStatus } from '@park/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { parkingRequestsApi } from '@/api';
import { parkingRequestKeys } from './query-keys';

export function useParkingRequests(status?: ParkingStatus) {
  return useQuery({
    queryKey: parkingRequestKeys.list(status),
    queryFn: ({ signal }) => parkingRequestsApi.list({ status }, { signal }),
    placeholderData: keepPreviousData,
  });
}
