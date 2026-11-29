import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import type { ApiErrorBody, ErrorCode } from '@park/shared';
import { AppError } from '../services/app-error';

export type HttpHandler = (
  request: HttpRequest,
  context: InvocationContext,
) => Promise<HttpResponseInit>;

const HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  INVALID_TRANSITION: 409,
  INTERNAL_ERROR: 500,
};

const errorResponse = (code: ErrorCode, message: string, details?: unknown): HttpResponseInit => {
  const jsonBody: ApiErrorBody = {
    error: details === undefined ? { code, message } : { code, message, details },
  };
  return { status: HTTP_STATUS[code], jsonBody };
};

export const withErrorHandling =
  (handler: HttpHandler): HttpHandler =>
  async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return errorResponse(error.code, error.message, error.details);
      }
      context.error(`Unhandled error in ${context.functionName}`, error);
      return errorResponse('INTERNAL_ERROR', 'Something went wrong');
    }
  };
