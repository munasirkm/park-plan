import type { HttpRequest } from '@azure/functions';
import { parseJsonBody } from '../../core/http/parse-json-body';
import { withErrorHandling } from '../../core/http/with-error-handling';
import type { ParkingRequestService } from '../../services/parking-request-service/parking-request-service';

const routeId = (request: HttpRequest): string => request.params.id ?? '';

const locationOf = (request: HttpRequest, id: string): string =>
  `${new URL(request.url).pathname.replace(/\/$/, '')}/${encodeURIComponent(id)}`;

export const createParkingRequestHandlers = (service: ParkingRequestService) => ({
  listParkingRequests: withErrorHandling(async (request) => ({
    status: 200,
    jsonBody: await service.list(Object.fromEntries(request.query)),
  })),

  getParkingRequest: withErrorHandling(async (request) => ({
    status: 200,
    jsonBody: await service.get(routeId(request)),
  })),

  createParkingRequest: withErrorHandling(async (request) => {
    const created = await service.create(await parseJsonBody(request));
    return {
      status: 201,
      headers: { Location: locationOf(request, created.id) },
      jsonBody: created,
    };
  }),

  updateParkingRequestStatus: withErrorHandling(async (request) => {
    const body = await parseJsonBody(request);
    return {
      status: 200,
      jsonBody: await service.updateStatus(routeId(request), body),
    };
  }),

  deleteParkingRequest: withErrorHandling(async (request) => {
    await service.delete(routeId(request));
    return { status: 204 };
  }),
});

export type ParkingRequestHandlers = ReturnType<typeof createParkingRequestHandlers>;
