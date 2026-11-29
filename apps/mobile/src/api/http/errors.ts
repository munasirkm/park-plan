import type { ApiErrorBody, ErrorCode } from '@park/shared';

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
