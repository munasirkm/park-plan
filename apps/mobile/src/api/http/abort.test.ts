import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { createRequestSignal } from './abort';

afterEach(() => {
  jest.useRealTimers();
});

describe('createRequestSignal', () => {
  it('aborts and reports a timeout once the time runs out', () => {
    jest.useFakeTimers();
    const { signal, isTimedOut } = createRequestSignal(1000);

    jest.advanceTimersByTime(999);
    expect(signal.aborted).toBe(false);

    jest.advanceTimersByTime(1);
    expect(signal.aborted).toBe(true);
    expect(isTimedOut()).toBe(true);
  });

  it('follows a caller signal without reporting a timeout', () => {
    const external = new AbortController();
    const { signal, isTimedOut, dispose } = createRequestSignal(1000, external.signal);

    external.abort();

    expect(signal.aborted).toBe(true);
    expect(isTimedOut()).toBe(false);
    dispose();
  });

  it('starts aborted when the caller signal already is', () => {
    const external = new AbortController();
    external.abort();

    const { signal, dispose } = createRequestSignal(1000, external.signal);

    expect(signal.aborted).toBe(true);
    dispose();
  });

  it('stops the timer and the caller listener on dispose', () => {
    jest.useFakeTimers();
    const external = new AbortController();
    const { signal, dispose } = createRequestSignal(1000, external.signal);

    dispose();
    external.abort();
    jest.advanceTimersByTime(1000);

    expect(signal.aborted).toBe(false);
  });
});
