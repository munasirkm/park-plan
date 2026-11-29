export interface RequestSignal {
  readonly signal: AbortSignal;
  isTimedOut(): boolean;
  dispose(): void;
}

export function createRequestSignal(timeoutMs: number, external?: AbortSignal): RequestSignal {
  const controller = new AbortController();
  let timedOut = false;

  const abort = () => controller.abort();
  const timer = setTimeout(() => {
    timedOut = true;
    abort();
  }, timeoutMs);

  if (external?.aborted) {
    abort();
  } else {
    external?.addEventListener('abort', abort);
  }

  return {
    signal: controller.signal,
    isTimedOut: () => timedOut,
    dispose: () => {
      clearTimeout(timer);
      external?.removeEventListener('abort', abort);
    },
  };
}
