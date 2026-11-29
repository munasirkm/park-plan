import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { createHttpClient, type FetchFn } from './http-client';
import { ApiError, NetworkError } from './errors';

const fakeResponse = (status: number, body = ''): Response =>
  ({ status, ok: status >= 200 && status < 300, text: async () => body }) as Response;

const TIMEOUT_MS = 1000;

const fetchMock = jest.fn<FetchFn>();
const { request } = createHttpClient({
  baseUrl: 'http://api.test/api/',
  timeoutMs: TIMEOUT_MS,
  fetch: fetchMock,
});

beforeEach(() => {
  fetchMock.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('createHttpClient().request', () => {
  it('sends a GET to the base URL, minus its trailing slash, and returns the parsed JSON', async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, '[{"id":"parking_1"}]'));

    await expect(request('parking-requests')).resolves.toEqual([{ id: 'parking_1' }]);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('http://api.test/api/parking-requests');
    expect(init).toMatchObject({
      method: 'GET',
      headers: { Accept: 'application/json' },
      body: null,
    });
  });

  it('sends a JSON body with a Content-Type header', async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, '{}'));

    await request('parking-requests/x/status', { method: 'PATCH', body: { status: 'rejected' } });

    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: 'PATCH',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: '{"status":"rejected"}',
    });
  });

  it('returns undefined for 204', async () => {
    fetchMock.mockResolvedValue(fakeResponse(204));
    await expect(request('parking-requests/x')).resolves.toBeUndefined();
  });

  it('throws an ApiError built from the standard error body', async () => {
    fetchMock.mockResolvedValue(
      fakeResponse(
        409,
        JSON.stringify({
          error: {
            code: 'INVALID_TRANSITION',
            message: 'Cannot change status from checked_out to approved',
            details: { currentStatus: 'checked_out', allowedTransitions: [] },
          },
        }),
      ),
    );

    const error = await request('parking-requests/x/status').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'INVALID_TRANSITION',
      httpStatus: 409,
      message: 'Cannot change status from checked_out to approved',
      details: { currentStatus: 'checked_out', allowedTransitions: [] },
    });
  });

  it.each([
    ['an HTML error page', 502, '<html>Bad gateway</html>'],
    ['a non-standard JSON body', 500, '{"message":"oops"}'],
    ['an invalid success body', 200, 'not json'],
  ])('throws a generic ApiError for %s', async (_label, status, body) => {
    fetchMock.mockResolvedValue(fakeResponse(status, body));

    const error = await request('parking-requests').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'INTERNAL_ERROR', httpStatus: status });
  });

  it('encodes query parameters and drops undefined ones', async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, '[]'));

    await request('parking-requests', { query: { status: 'checked in', note: undefined } });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://api.test/api/parking-requests?status=checked+in',
    );
  });

  it('returns the schema output when the body matches', async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, '{"id":"parking_1"}'));
    const schema = {
      safeParse: (value: unknown) => ({ success: true as const, data: { parsed: value } }),
    };

    await expect(request('parking-requests/x', { schema })).resolves.toEqual({
      parsed: { id: 'parking_1' },
    });
  });

  it('throws a generic ApiError when the body does not match the schema', async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, '{"id":1}'));
    const issues = [{ path: ['id'], message: 'Expected string' }];
    const schema = { safeParse: () => ({ success: false as const, error: issues }) };

    const error = await request('parking-requests/x', { schema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'INTERNAL_ERROR', httpStatus: 200, details: issues });
  });

  it('throws a NetworkError when fetch fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(request('parking-requests')).rejects.toBeInstanceOf(NetworkError);
  });

  it(`throws a NetworkError after ${TIMEOUT_MS} ms without a response`, async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const assertion = expect(request('parking-requests')).rejects.toBeInstanceOf(NetworkError);
    jest.advanceTimersByTime(TIMEOUT_MS);
    await assertion;
  });

  it('passes a cancellation from the caller through unchanged', async () => {
    const cancelled = new Error('cancelled');
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(cancelled));
        }),
    );
    const controller = new AbortController();

    const promise = request('parking-requests', { signal: controller.signal });
    controller.abort();

    await expect(promise).rejects.toBe(cancelled);
  });
});

describe('createHttpClient', () => {
  it('uses the global fetch when none is given', async () => {
    const globalFetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(fakeResponse(200, '{"ok":true}'));
    try {
      const client = createHttpClient({ baseUrl: 'http://other.test' });
      await expect(client.request('health')).resolves.toEqual({ ok: true });
      expect(globalFetch.mock.calls[0]?.[0]).toBe('http://other.test/health');
    } finally {
      globalFetch.mockRestore();
    }
  });
});
