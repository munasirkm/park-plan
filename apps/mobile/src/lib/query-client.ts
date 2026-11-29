import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api';

const QUERY_RETRIES = 1;

const isRetryable = (error: unknown) => !(error instanceof ApiError && error.httpStatus < 500);

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => failureCount < QUERY_RETRIES && isRetryable(error),
      },
      mutations: {
        retry: 0,
      },
    },
  });

export const queryClient = createQueryClient();
