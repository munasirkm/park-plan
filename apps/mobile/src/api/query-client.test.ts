import { describe, expect, it } from '@jest/globals';
import { ApiError, NetworkError } from './errors';
import { createQueryClient } from './query-client';

const { queries, mutations } = createQueryClient().getDefaultOptions();
const retryQuery = queries?.retry as (failureCount: number, error: Error) => boolean;

describe('createQueryClient', () => {
  it('retries a failed query once for network and server errors', () => {
    for (const error of [new NetworkError('down'), new ApiError('INTERNAL_ERROR', 'x', 500)]) {
      expect(retryQuery(0, error)).toBe(true);
      expect(retryQuery(1, error)).toBe(false);
    }
  });

  it('does not retry client errors such as NOT_FOUND', () => {
    expect(retryQuery(0, new ApiError('NOT_FOUND', 'Missing', 404))).toBe(false);
  });

  it('never retries mutations', () => {
    expect(mutations?.retry).toBe(0);
  });
});
