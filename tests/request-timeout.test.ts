import { fetchWithTimeout } from '../src/lib/request-timeout';

function hangingFetch() {
 return jest.fn((_input: unknown, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
  init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
 }));
}
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('a request that never answers is aborted after the timeout', async () => {
 const base = hangingFetch();
 const request = fetchWithTimeout(1000, base as unknown as typeof fetch)('https://example.test');
 jest.advanceTimersByTime(999);
 expect(base.mock.calls[0]![1]!.signal!.aborted).toBe(false);
 jest.advanceTimersByTime(1);
 await expect(request).rejects.toMatchObject({ name: 'AbortError' });
});
test('a fast answer is returned and its timer cleared', async () => {
 const response = { ok: true } as Response;
 const base = jest.fn().mockResolvedValue(response);
 await expect(fetchWithTimeout(1000, base)('https://example.test', { method: 'POST' })).resolves.toBe(response);
 expect(base).toHaveBeenCalledWith('https://example.test', expect.objectContaining({ method: 'POST' }));
 expect(jest.getTimerCount()).toBe(0);
});
test("the caller's own abort still cancels the request", async () => {
 const base = hangingFetch(); const caller = new AbortController();
 const request = fetchWithTimeout(60000, base as unknown as typeof fetch)('https://example.test', { signal: caller.signal });
 caller.abort();
 await expect(request).rejects.toMatchObject({ name: 'AbortError' });
});
