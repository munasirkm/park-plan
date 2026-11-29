import {
  parkingRequestRoutes as routes,
  parkingRequestSchema,
  type ParkingRequest,
  type ParkingStatus,
  type UpdateStatusInput,
} from '@park/shared';
import type { CallOptions, HttpClient } from '../http/http-client';

export interface ListParkingRequestsParams {
  status?: ParkingStatus | undefined;
}

export interface ParkingRequestsApi {
  list(params?: ListParkingRequestsParams, options?: CallOptions): Promise<ParkingRequest[]>;
  get(id: string, options?: CallOptions): Promise<ParkingRequest>;
  updateStatus(
    id: string,
    input: UpdateStatusInput,
    options?: CallOptions,
  ): Promise<ParkingRequest>;
}

const parkingRequestListSchema = parkingRequestSchema.array();

const encodeId = (id: string) => encodeURIComponent(id);

export const createParkingRequestsApi = (http: HttpClient): ParkingRequestsApi => ({
  list: ({ status } = {}, { signal } = {}) =>
    http.request(routes.list, { query: { status }, schema: parkingRequestListSchema, signal }),

  get: (id, { signal } = {}) =>
    http.request(routes.item(encodeId(id)), { schema: parkingRequestSchema, signal }),

  updateStatus: (id, input, { signal } = {}) =>
    http.request(routes.status(encodeId(id)), {
      method: 'PATCH',
      body: input,
      schema: parkingRequestSchema,
      signal,
    }),
});
