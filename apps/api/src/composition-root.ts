import { createParkingRequestHandlers } from './handlers/parking-request-handlers';
import { InMemoryParkingRequestRepository } from './repositories/in-memory-parking-request-repository';
import { createSeedData } from './repositories/seed-data';
import { ParkingRequestService } from './services/parking-request-service';

const repository = new InMemoryParkingRequestRepository(createSeedData());

export const parkingRequestService = new ParkingRequestService(repository);

export const parkingRequestHandlers = createParkingRequestHandlers(parkingRequestService);
