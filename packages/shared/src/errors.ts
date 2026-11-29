import { z } from 'zod';
import type { ParkingStatus } from './enums';

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'INVALID_TRANSITION',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface FieldIssue {
  field: string;
  message: string;
}

export interface InvalidTransitionDetails {
  currentStatus: ParkingStatus;
  allowedTransitions: readonly ParkingStatus[];
}

const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export const isApiErrorBody = (value: unknown): value is ApiErrorBody =>
  apiErrorBodySchema.safeParse(value).success;
