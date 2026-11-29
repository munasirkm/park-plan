import {
  parkingRequestRoutes as routes,
  type ParkingRequest,
  type ParkingStatus,
  type UpdateStatusInput,
} from '@park/shared';
import { request } from './client';

export const listParkingRequests = (
  status?: ParkingStatus,
  signal?: AbortSignal,
): Promise<ParkingRequest[]> =>
  request(status ? `${routes.list}?status=${encodeURIComponent(status)}` : routes.list, {
    signal,
  });

export const getParkingRequest = (id: string, signal?: AbortSignal): Promise<ParkingRequest> =>
  request(routes.item(encodeURIComponent(id)), { signal });

export const updateParkingRequestStatus = (
  id: string,
  input: UpdateStatusInput,
): Promise<ParkingRequest> =>
  request(routes.status(encodeURIComponent(id)), { method: 'PATCH', body: input });
