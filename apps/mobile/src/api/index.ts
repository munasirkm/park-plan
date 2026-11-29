import { env } from '@/config/env';
import { createHttpClient } from './http/http-client';
import { createParkingRequestsApi } from './parking-requests/parking-requests.api';

export { ApiError, NetworkError, isApiError } from './http/errors';
export {
  createHttpClient,
  type CallOptions,
  type FetchFn,
  type HttpClient,
  type HttpClientConfig,
} from './http/http-client';
export {
  createParkingRequestsApi,
  type ListParkingRequestsParams,
  type ParkingRequestsApi,
} from './parking-requests/parking-requests.api';

const httpClient = createHttpClient({ baseUrl: env.apiUrl });

export const parkingRequestsApi = createParkingRequestsApi(httpClient);
