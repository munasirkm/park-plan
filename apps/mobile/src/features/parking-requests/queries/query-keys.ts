import type { ParkingStatus } from '@park/shared';

export const parkingRequestKeys = {
  all: ['parking-requests'] as const,
  lists: () => [...parkingRequestKeys.all, 'list'] as const,
  list: (status?: ParkingStatus) => [...parkingRequestKeys.lists(), status ?? 'all'] as const,
  details: () => [...parkingRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...parkingRequestKeys.details(), id] as const,
};
