import {
  PARKING_STATUSES,
  PARKING_STATUS_LABELS,
  type ApiErrorBody,
  type ErrorCode,
  type ParkingStatus,
} from '@park/shared';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly httpStatus: number,
    readonly details?: unknown,
  ) {
    super(message);
  }

  static fromBody({ error }: ApiErrorBody, httpStatus: number): ApiError {
    return new ApiError(error.code, error.message, httpStatus, error.details);
  }
}

export class NetworkError extends Error {
  override readonly name = 'NetworkError';

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
  }
}

export const isApiError = (error: unknown, code: ErrorCode): error is ApiError =>
  error instanceof ApiError && error.code === code;

const isParkingStatus = (value: unknown): value is ParkingStatus =>
  (PARKING_STATUSES as readonly unknown[]).includes(value);

const currentStatusOf = (details: unknown): ParkingStatus | undefined => {
  if (typeof details !== 'object' || details === null || !('currentStatus' in details)) {
    return undefined;
  }
  return isParkingStatus(details.currentStatus) ? details.currentStatus : undefined;
};

export function toUserMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check that the API is running.";
  }
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Please try again.';
  }
  switch (error.code) {
    case 'INVALID_TRANSITION': {
      const status = currentStatusOf(error.details);
      return status
        ? `This request has changed. It's now ${PARKING_STATUS_LABELS[status].toLowerCase()}.`
        : 'This request has changed.';
    }
    case 'NOT_FOUND':
      return 'This request no longer exists.';
    default:
      return error.message;
  }
}
