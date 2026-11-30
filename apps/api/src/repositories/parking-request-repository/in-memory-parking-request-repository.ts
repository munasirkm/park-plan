import type { ParkingRequest } from '@park/shared';
import type {
  ParkingRequestFilter,
  ParkingRequestPatch,
  ParkingRequestRepository,
} from './parking-request-repository';

export class InMemoryParkingRequestRepository implements ParkingRequestRepository {
  private readonly records = new Map<string, ParkingRequest>();

  constructor(initial: readonly ParkingRequest[] = []) {
    for (const record of initial) {
      this.insert(record);
    }
  }

  async list(filter: ParkingRequestFilter = {}): Promise<ParkingRequest[]> {
    const { status } = filter;
    return [...this.records.values()]
      .filter((record) => status === undefined || record.status === status)
      .map((record) => structuredClone(record));
  }

  async getById(id: string): Promise<ParkingRequest | undefined> {
    const record = this.records.get(id);
    return record && structuredClone(record);
  }

  async create(record: ParkingRequest): Promise<ParkingRequest> {
    this.insert(record);
    return structuredClone(record);
  }

  async update(id: string, patch: ParkingRequestPatch): Promise<ParkingRequest | undefined> {
    const existing = this.records.get(id);
    if (!existing) {
      return undefined;
    }
    const updated: ParkingRequest = { ...existing, ...structuredClone(patch), id };
    this.records.set(id, updated);
    return structuredClone(updated);
  }

  async delete(id: string): Promise<boolean> {
    return this.records.delete(id);
  }

  private insert(record: ParkingRequest): void {
    if (this.records.has(record.id)) {
      throw new Error(`Parking request ${record.id} already exists`);
    }
    this.records.set(record.id, structuredClone(record));
  }
}
