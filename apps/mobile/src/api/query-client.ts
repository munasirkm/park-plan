import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors';

const QUERY_RETRIES = 1;

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          failureCount < QUERY_RETRIES && !(error instanceof ApiError && error.httpStatus < 500),
      },
      mutations: {
        retry: 0,
      },
    },
  });

export const queryClient = createQueryClient();
