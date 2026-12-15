import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '../components/Toast';
import { celebrate } from '../components/celebrate';
import { useWedding } from '../wedding/WeddingProvider';
import { weddingError } from '../wedding/validation';
import type { Task, TaskStatus } from './models';
import { taskInput, type createPlanningService } from './service';

type Options = { tasks: Task[]; service: ReturnType<typeof createPlanningService> | null; reload: () => Promise<void>; patchTask: (id: string, patch: Partial<Task>) => void };
const counted = (t: Task) => !['cancelled', 'archived'].includes(t.status);

// Tick a task done instantly, save in the background, and offer Undo. Saves for one task run in order,
// each with the version the previous save produced, so quick tap-then-undo never trips the conflict check.
export function useTaskCompletion({ tasks, service, reload, patchTask }: Options) {
 const toast = useToast(); const { ceremonies } = useWedding();
 const latest = useRef(tasks);
 useEffect(() => { latest.current = tasks; }, [tasks]);
 const undoRef = useRef<(id: string, status: TaskStatus) => void>(() => {});
 const versions = useRef(new Map<string, number>());
 const queue = useRef(new Map<string, Promise<void>>());
 const pending = useRef(0);

 const milestone = useCallback((done: Task) => {
  const all = latest.current.map((t) => t.id === done.id ? { ...t, status: 'completed' as TaskStatus } : t).filter(counted);
  if (all.length > 1 && all.every((t) => t.status === 'completed')) return 'Every task in your plan is done.';
  for (const link of done.task_ceremonies) {
   const group = all.filter((t) => t.task_ceremonies.some((c) => c.ceremony_id === link.ceremony_id));
   const title = ceremonies.find((c) => c.id === link.ceremony_id)?.title;
   if (title && group.length > 1 && group.every((t) => t.status === 'completed')) return `Everything for ${title} is done.`;
  }
  return '';
 }, [ceremonies]);

 const setStatus = useCallback((id: string, status: TaskStatus, announce: boolean) => {
  const task = latest.current.find((t) => t.id === id);
  if (!task || !service || task.status === status) return;
  const previous = task.status;
  patchTask(id, { status });
  if (announce) {
   const done = status === 'completed'; const message = done ? milestone(task) : '';
   if (message) celebrate();
   toast({ message: message || (done ? `Completed: ${task.title}` : `Reopened: ${task.title}`), actionLabel: 'Undo', onAction: () => undoRef.current(id, previous) });
  }
  pending.current += 1;
  const run = (queue.current.get(id) ?? Promise.resolve()).then(async () => {
   const current = latest.current.find((t) => t.id === id) ?? task;
   const version = Math.max(versions.current.get(id) ?? 0, current.version);
   try {
    await service.save({ ...taskInput(current), status }, version);
    versions.current.set(id, version + 1); patchTask(id, { status, version: version + 1 });
   } catch (e) {
    patchTask(id, { status: previous });
    toast({ message: `Couldn’t save “${task.title}”. ${weddingError(e)}`, tone: 'error' });
   }
  }).finally(() => {
   pending.current -= 1;
   if (queue.current.get(id) === run) queue.current.delete(id);
   if (pending.current === 0) void reload();
  });
  queue.current.set(id, run);
 }, [service, patchTask, toast, milestone, reload]);

 useEffect(() => { undoRef.current = (id, status) => setStatus(id, status, false); }, [setStatus]);
 const toggle = useCallback((task: Task) => setStatus(task.id, task.status === 'completed' ? 'not_started' : 'completed', true), [setStatus]);
 return { toggle };
}
