import { isApiErrorBody } from '@park/shared';
import { createRequestSignal } from './abort';
import { ApiError, NetworkError } from './errors';

export const DEFAULT_TIMEOUT_MS = 10_000;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryParams = Record<string, string | undefined>;

export interface ResponseSchema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: unknown };
}

export interface CallOptions {
  signal?: AbortSignal | undefined;
}

export interface RequestOptions<T> extends CallOptions {
  method?: HttpMethod;
  query?: QueryParams;
  body?: unknown;
  schema?: ResponseSchema<T>;
}

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export interface HttpClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  fetch?: FetchFn;
}

export interface HttpClient {
  request<T>(path: string, options?: RequestOptions<T>): Promise<T>;
}

const unexpectedResponse = (httpStatus: number, details?: unknown) =>
  new ApiError(
    'INTERNAL_ERROR',
    `The server returned an unexpected response (HTTP ${httpStatus})`,
    httpStatus,
    details,
  );

function buildUrl(baseUrl: string, path: string, query: QueryParams = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.append(key, value);
    }
  }
  const search = params.toString();
  return `${baseUrl}/${path}${search ? `?${search}` : ''}`;
}

function buildInit(method: HttpMethod, body: unknown, signal: AbortSignal): RequestInit {
  const hasBody = body !== undefined;
  return {
    method,
    headers: hasBody
      ? { Accept: 'application/json', 'Content-Type': 'application/json' }
      : { Accept: 'application/json' },
    body: hasBody ? JSON.stringify(body) : null,
    signal,
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function readResponse<T>(response: Response, schema?: ResponseSchema<T>): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const body = parseJson(await response.text());

  if (!response.ok || body === undefined) {
    throw isApiErrorBody(body)
      ? ApiError.fromBody(body, response.status)
      : unexpectedResponse(response.status);
  }
  if (!schema) {
    return body as T;
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw unexpectedResponse(response.status, parsed.error);
  }
  return parsed.data;
}

export function createHttpClient({
  baseUrl,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetch: fetchImpl = (url, init) => fetch(url, init),
}: HttpClientConfig): HttpClient {
  const root = baseUrl.replace(/\/+$/, '');

  return {
    async request<T>(
      path: string,
      { method = 'GET', query, body, schema, signal }: RequestOptions<T> = {},
    ): Promise<T> {
      const requestSignal = createRequestSignal(timeoutMs, signal);

      try {
        const response = await fetchImpl(
          buildUrl(root, path, query),
          buildInit(method, body, requestSignal.signal),
        );
        return await readResponse(response, schema);
      } catch (error) {
        if (error instanceof ApiError || signal?.aborted) {
          throw error;
        }
        const reason = requestSignal.isTimedOut()
          ? `No response within ${timeoutMs / 1000} seconds`
          : 'Network request failed';
        throw new NetworkError(reason, { cause: error });
      } finally {
        requestSignal.dispose();
      }
    },
  };
}
