import { describe, expect, it } from '@jest/globals';
import { ApiError, NetworkError } from '@/api';
import { toUserMessage } from './error-messages';

describe('toUserMessage', () => {
  it('explains a network error', () => {
    expect(toUserMessage(new NetworkError('Network request failed'))).toBe(
      "Can't reach the server. Check that the API is running.",
    );
  });

  it('names the current status for INVALID_TRANSITION', () => {
    const error = new ApiError('INVALID_TRANSITION', 'Cannot change', 409, {
      currentStatus: 'checked_out',
      allowedTransitions: [],
    });
    expect(toUserMessage(error)).toBe("This request has changed. It's now checked out.");
  });

  it.each([undefined, null, {}, { currentStatus: 'parked' }])(
    'falls back when INVALID_TRANSITION details are %j',
    (details) => {
      const error = new ApiError('INVALID_TRANSITION', 'Cannot change', 409, details);
      expect(toUserMessage(error)).toBe('This request has changed.');
    },
  );

  it('explains NOT_FOUND', () => {
    expect(toUserMessage(new ApiError('NOT_FOUND', 'Parking request x was not found', 404))).toBe(
      'This request no longer exists.',
    );
  });

  it("uses the server's message for other API errors", () => {
    const error = new ApiError('VALIDATION_ERROR', 'parkingSpotId is required when approving', 400);
    expect(toUserMessage(error)).toBe('parkingSpotId is required when approving');
  });

  it('uses a generic message for unknown errors', () => {
    expect(toUserMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });
});
