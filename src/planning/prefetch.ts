import type { Task } from './models';

// The wedding loader starts the task read alongside the ceremony/member reads, so the dashboard
// does not wait for one more round trip after the wedding arrives. Each prefetch is used at most once.
const FRESH_MS = 10_000;
const pending = new Map<string, { at: number; tasks: Promise<Task[]> }>();

export function prefetchTasks(weddingId: string, load: () => Promise<Task[]>) {
  const tasks = load();
  tasks.catch(() => undefined); // The consumer sees the failure; nobody else should.
  pending.set(weddingId, { at: Date.now(), tasks });
}
export function takePrefetchedTasks(weddingId: string): Promise<Task[]> | undefined {
  const entry = pending.get(weddingId);
  pending.delete(weddingId);
  return entry && Date.now() - entry.at < FRESH_MS ? entry.tasks : undefined;
}
export function clearPrefetchedTasks() { pending.clear(); }
