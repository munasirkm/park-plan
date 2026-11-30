import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  type ResponseConfig,
} from '@asteasolutions/zod-to-openapi';
import {
  createParkingRequestSchema,
  ERROR_CODES,
  formatZodIssues,
  parkingRequestSchema,
  parkingStatusSchema,
  updateStatusSchema,
  type ApiErrorBody,
  type CreateParkingRequestInput,
  type FieldIssue,
  type InvalidTransitionDetails,
  type ParkingRequest,
  type ParkingStatus,
  type UpdateStatusInput,
} from '@park/shared';
import { z } from 'zod';
import { createSeedData } from '../../repositories/parking-request-repository/seed-data';
import type { AppError } from '../http/app-error';

extendZodWithOpenApi(z);

const seed = createSeedData();

export const seedExample = (status: ParkingStatus): ParkingRequest => {
  const record = seed.find((request) => request.status === status);
  if (!record) {
    throw new Error(`Seed data has no ${status} request`);
  }
  return record;
};

export const createExample: CreateParkingRequestInput = {
  driverName: 'Jan Kowalski',
  licensePlate: 'PO-12345',
  truckType: 'tanker',
  requestedFrom: '2026-12-01T18:00:00.000Z',
  requestedUntil: '2026-12-02T06:00:00.000Z',
  note: 'Arriving late',
};

export const statusExamples: Record<string, { summary: string; value: UpdateStatusInput }> = {
  approve: {
    summary: 'Approve and assign a spot',
    value: { status: 'approved', parkingSpotId: 'D-01' },
  },
  reject: { summary: 'Reject', value: { status: 'rejected' } },
  checkIn: { summary: 'Check in', value: { status: 'checked_in' } },
  checkOut: { summary: 'Check out', value: { status: 'checked_out' } },
};

export const registry = new OpenAPIRegistry();

export const parkingRequest = registry.register(
  'ParkingRequest',
  parkingRequestSchema.openapi({ example: seedExample('approved') }),
);

export const createParkingRequest = registry.register(
  'CreateParkingRequest',
  createParkingRequestSchema.openapi({ example: createExample }),
);

export const updateStatus = registry.register('UpdateParkingRequestStatus', updateStatusSchema);

const fieldIssue = registry.register(
  'FieldIssue',
  z.object({ field: z.string(), message: z.string() }) satisfies z.ZodType<FieldIssue>,
);

const invalidTransitionDetails = registry.register(
  'InvalidTransitionDetails',
  z.object({
    currentStatus: parkingStatusSchema,
    allowedTransitions: z.array(parkingStatusSchema),
  }) satisfies z.ZodType<InvalidTransitionDetails>,
);

const apiError = registry.register(
  'ApiError',
  z.object({
    error: z.object({
      code: z.enum(ERROR_CODES),
      message: z.string(),
      details: z
        .union([z.array(fieldIssue), invalidTransitionDetails])
        .optional()
        .openapi({
          description:
            'Field issues for VALIDATION_ERROR, or the current status and allowed transitions for INVALID_TRANSITION.',
        }),
    }),
  }) satisfies z.ZodType<ApiErrorBody>,
);

export const json = (schema: z.ZodTypeAny) => ({ 'application/json': { schema } });

export const issuesFor = (schema: z.ZodTypeAny, input: unknown): FieldIssue[] => {
  const result = schema.safeParse(input);
  return result.success ? [] : formatZodIssues(result.error);
};

export const errorResponse = (
  description: string,
  examples: Record<string, AppError>,
): ResponseConfig => ({
  description,
  content: {
    'application/json': {
      schema: apiError,
      examples: Object.fromEntries(
        Object.entries(examples).map(([name, { code, message, details }]) => [
          name,
          { summary: message, value: { error: { code, message, details } } },
        ]),
      ),
    },
  },
});
