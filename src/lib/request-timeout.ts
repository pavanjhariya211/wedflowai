// Give up on any backend request that has not answered within `ms`, so a stalled
// connection surfaces as a retryable "could not connect" error instead of a screen
// that spins forever. A caller's own abort signal still works.
export const REQUEST_TIMEOUT_MS = 20000;

export function fetchWithTimeout(ms: number = REQUEST_TIMEOUT_MS, base?: typeof fetch): typeof fetch {
 return (input, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const outer = init?.signal;
  const forward = () => controller.abort();
  if (outer) {
   if (outer.aborted) controller.abort();
   else outer.addEventListener('abort', forward);
  }
  const send = base ?? globalThis.fetch;
  return send(input, { ...init, signal: controller.signal }).finally(() => {
   clearTimeout(timer);
   outer?.removeEventListener('abort', forward);
  });
 };
}
