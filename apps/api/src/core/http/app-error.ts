import {
  getAllowedTransitions,
  type ErrorCode,
  type FieldIssue,
  type InvalidTransitionDetails,
  type ParkingStatus,
} from '@park/shared';

export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const validationError = (message: string, details?: FieldIssue[]): AppError =>
  new AppError('VALIDATION_ERROR', message, details);

export const notFound = (id: string): AppError =>
  new AppError('NOT_FOUND', `Parking request ${id} was not found`);

export const invalidTransition = (current: ParkingStatus, requested: ParkingStatus): AppError => {
  const details: InvalidTransitionDetails = {
    currentStatus: current,
    allowedTransitions: [...getAllowedTransitions(current)],
  };
  return new AppError(
    'INVALID_TRANSITION',
    `Cannot change status from ${current} to ${requested}`,
    details,
  );
};
