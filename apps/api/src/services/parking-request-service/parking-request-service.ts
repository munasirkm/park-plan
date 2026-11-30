import { randomUUID } from 'node:crypto';
import {
  canTransition,
  createParkingRequestSchema,
  formatZodIssues,
  listQuerySchema,
  updateStatusSchema,
  validateDateRange,
  type ParkingRequest,
} from '@park/shared';
import type { ParkingRequestRepository } from '../../repositories/parking-request-repository/parking-request-repository';
import { invalidTransition, notFound, validationError } from '../../core/http/app-error';

export type IdGenerator = () => string;

export class ParkingRequestService {
  constructor(
    private readonly repository: ParkingRequestRepository,
    private readonly generateId: IdGenerator = randomUUID,
  ) {}

  async list(query: unknown = {}): Promise<ParkingRequest[]> {
    const parsed = listQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw validationError('Invalid query parameters', formatZodIssues(parsed.error));
    }
    return this.repository.list(parsed.data);
  }

  async get(id: string): Promise<ParkingRequest> {
    const record = await this.repository.getById(id);
    if (!record) {
      throw notFound(id);
    }
    return record;
  }

  async create(input: unknown): Promise<ParkingRequest> {
    const parsed = createParkingRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw validationError('Invalid request body', formatZodIssues(parsed.error));
    }
    const dateIssues = validateDateRange(parsed.data);
    if (dateIssues.length > 0) {
      throw validationError('requestedUntil must be later than requestedFrom', dateIssues);
    }
    return this.repository.create({
      ...parsed.data,
      id: `parking_${this.generateId()}`,
      status: 'pending',
    });
  }

  // The order of these checks is part of the API contract (spec checks 2, 4, 5, 6).
  async updateStatus(id: string, input: unknown): Promise<ParkingRequest> {
    const parsed = updateStatusSchema.safeParse(input);
    if (!parsed.success) {
      throw validationError('Invalid request body', formatZodIssues(parsed.error));
    }
    const { status, parkingSpotId } = parsed.data;

    const current = await this.get(id);

    if (!canTransition(current.status, status)) {
      throw invalidTransition(current.status, status);
    }

    if (status === 'approved' && parkingSpotId === undefined) {
      throw validationError('parkingSpotId is required when approving', [
        { field: 'parkingSpotId', message: 'Required when status is approved' },
      ]);
    }
    if (status !== 'approved' && parkingSpotId !== undefined) {
      throw validationError('parkingSpotId is only allowed when approving', [
        { field: 'parkingSpotId', message: 'Only allowed when status is approved' },
      ]);
    }

    const updated = await this.repository.update(
      id,
      status === 'approved' ? { status, parkingSpotId } : { status },
    );
    if (!updated) {
      throw notFound(id);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    if (!(await this.repository.delete(id))) {
      throw notFound(id);
    }
  }
}
