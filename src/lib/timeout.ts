/** Reads that hang (a stalled network, a sleeping tab) should end in a retryable error, not an endless skeleton. */
export const READ_TIMEOUT_MS = 20_000;
export class TimeoutError extends Error {
  constructor() { super('The request took too long.'); this.name = 'TimeoutError'; }
}
export function withTimeout<T>(work: PromiseLike<T>, ms = READ_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new TimeoutError()), ms); });
  return Promise.race([Promise.resolve(work), expired]).finally(() => clearTimeout(timer));
}
