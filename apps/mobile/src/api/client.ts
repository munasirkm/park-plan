import { isApiErrorBody } from '@park/shared';
import { env } from '@/config/env';
import { ApiError, NetworkError } from './errors';

export const REQUEST_TIMEOUT_MS = 10_000;

export interface RequestOptions {
  method?: 'GET' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal | undefined;
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

async function readResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const body = parseJson(await response.text());
  if (response.ok && body !== undefined) {
    return body as T;
  }
  if (isApiErrorBody(body)) {
    throw ApiError.fromBody(body, response.status);
  }
  throw new ApiError(
    'INTERNAL_ERROR',
    `The server returned an unexpected response (HTTP ${response.status})`,
    response.status,
  );
}

export async function request<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) {
    abort();
  }

  try {
    const response = await fetch(`${env.apiUrl}/${path}`, {
      method,
      headers:
        body === undefined
          ? { Accept: 'application/json' }
          : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? null : JSON.stringify(body),
      signal: controller.signal,
    });
    return await readResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) {
      throw error;
    }
    const reason = controller.signal.aborted
      ? `No response within ${REQUEST_TIMEOUT_MS / 1000} seconds`
      : 'Network request failed';
    throw new NetworkError(reason, { cause: error });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
