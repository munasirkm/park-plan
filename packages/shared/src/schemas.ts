import { z } from 'zod';
import { PARKING_STATUSES, TRUCK_TYPES } from './enums';
import type { FieldIssue } from './errors';

const requiredString = z.string().trim().min(1, 'Must not be empty');

export const parkingStatusSchema = z.enum(PARKING_STATUSES);

export const truckTypeSchema = z.enum(TRUCK_TYPES);

export const isoDateTime = z
  .string()
  .datetime({ offset: true, message: 'Must be an ISO 8601 date-time' })
  .transform((value) => new Date(value).toISOString());

// Unknown keys (id, status, parkingSpotId, ...) are stripped, not rejected.
export const createParkingRequestSchema = z.object({
  driverName: requiredString,
  licensePlate: requiredString,
  truckType: truckTypeSchema,
  requestedFrom: isoDateTime,
  requestedUntil: isoDateTime,
  note: z.string().optional(),
});

// parkingSpotId is not required for 'approved' here: that rule runs after the
// existence and transition checks, so it lives in the service.
export const updateStatusSchema = z.object({
  status: parkingStatusSchema,
  parkingSpotId: requiredString.optional(),
});

export const listQuerySchema = z.object({
  status: parkingStatusSchema.optional(),
});

export type CreateParkingRequestInput = z.infer<typeof createParkingRequestSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;

export const validateDateRange = (
  input: Pick<CreateParkingRequestInput, 'requestedFrom' | 'requestedUntil'>,
): FieldIssue[] =>
  Date.parse(input.requestedUntil) > Date.parse(input.requestedFrom)
    ? []
    : [{ field: 'requestedUntil', message: 'Must be later than requestedFrom' }];

export const formatZodIssues = (error: z.ZodError): FieldIssue[] =>
  error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : '(root)',
    message: issue.message,
  }));
