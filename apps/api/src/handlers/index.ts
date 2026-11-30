import { apiDocHandlers } from './api-doc-handler/api-doc-handlers';
import { createParkingRequestHandlers } from './parking-request-handler/parking-request-handlers';
import { InMemoryParkingRequestRepository } from '../repositories/parking-request-repository/in-memory-parking-request-repository';
import { createSeedData } from '../repositories/parking-request-repository/seed-data';
import { ParkingRequestService } from '../services/parking-request-service/parking-request-service';

const repository = new InMemoryParkingRequestRepository(createSeedData());
const parkingRequestService = new ParkingRequestService(repository);

export const handlers = {
  parkingRequests: createParkingRequestHandlers(parkingRequestService),
  apiDocs: apiDocHandlers,
};
