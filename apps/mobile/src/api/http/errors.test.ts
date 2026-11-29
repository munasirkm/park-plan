import { describe, expect, it } from '@jest/globals';
import { ApiError, isApiError } from './errors';

describe('ApiError.fromBody', () => {
  it('copies the code, message and details from the standard error body', () => {
    const error = ApiError.fromBody(
      { error: { code: 'NOT_FOUND', message: 'Missing', details: { id: 'x' } } },
      404,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Missing',
      httpStatus: 404,
      details: { id: 'x' },
    });
  });
});

describe('isApiError', () => {
  it('matches an ApiError with the given code only', () => {
    const error = new ApiError('NOT_FOUND', 'Missing', 404);
    expect(isApiError(error, 'NOT_FOUND')).toBe(true);
    expect(isApiError(error, 'INVALID_TRANSITION')).toBe(false);
    expect(isApiError(new Error('Missing'), 'NOT_FOUND')).toBe(false);
  });
});
