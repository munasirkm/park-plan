import type { ParkingRequest, ParkingStatus } from '@park/shared';

export interface ParkingRequestFilter {
  status?: ParkingStatus | undefined;
}

export type ParkingRequestPatch = Partial<Omit<ParkingRequest, 'id'>>;

export interface ReadOnlyParkingRequestRepository {
  list(filter?: ParkingRequestFilter): Promise<ParkingRequest[]>;
  getById(id: string): Promise<ParkingRequest | undefined>;
}

export interface ParkingRequestRepository extends ReadOnlyParkingRequestRepository {
  create(record: ParkingRequest): Promise<ParkingRequest>;
  update(id: string, patch: ParkingRequestPatch): Promise<ParkingRequest | undefined>;
  delete(id: string): Promise<boolean>;
}
