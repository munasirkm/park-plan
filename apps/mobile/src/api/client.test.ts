import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { request, REQUEST_TIMEOUT_MS } from './client';
import { ApiError, NetworkError } from './errors';

jest.mock('@/config/env', () => ({ env: { apiUrl: 'http://api.test/api' } }));

const fakeResponse = (status: number, body = ''): Response =>
  ({ status, ok: status >= 200 && status < 300, text: async () => body }) as Response;

const spyOnFetch = () => jest.spyOn(globalThis, 'fetch');
let fetchMock: ReturnType<typeof spyOnFetch>;

beforeEach(() => {
  fetchMock = spyOnFetch();
});

afterEach(() => {
  fetchMock.mockRestore();
  jest.useRealTimers();
});

describe('request', () => {
  it('sends a GET to the API base URL and returns the parsed JSON', async () => {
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

  it('throws a NetworkError when fetch fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(request('parking-requests')).rejects.toBeInstanceOf(NetworkError);
  });

  it(`throws a NetworkError after ${REQUEST_TIMEOUT_MS} ms without a response`, async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const assertion = expect(request('parking-requests')).rejects.toBeInstanceOf(NetworkError);
    jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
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
