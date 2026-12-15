import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { useTaskCompletion } from '../src/planning/useTaskCompletion';
import type { Task } from '../src/planning/models';

const mockToast = jest.fn();
const mockCelebrate = jest.fn();
jest.mock('../src/components/Toast', () => ({ useToast: () => mockToast }));
jest.mock('../src/components/celebrate', () => ({ celebrate: () => mockCelebrate() }));
jest.mock('../src/wedding/WeddingProvider', () => ({ useWedding: () => ({ ceremonies: [{ id: 'c1', title: 'Haldi' }] }) }));

const base = (id: string, extra: Partial<Task> = {}): Task => ({
 id, wedding_id: 'w', workspace_id: 's', title: `Task ${id}`, category: 'Venue', notes: '', owner_id: 'u', personal: false,
 planned_start: null, due_date: null, status: 'not_started', priority: 'normal', date_kind: 'planned', template_key: null,
 version: 1, task_ceremonies: [], ...extra,
} as Task);

async function setup(initial: Task[], save: jest.Mock) {
 const reload = jest.fn(async () => {});
 return { reload, ...await renderHook(() => {
  const [tasks, setTasks] = useState(initial);
  const patchTask = (id: string, patch: Partial<Task>) => setTasks((all) => all.map((t) => t.id === id ? { ...t, ...patch } : t));
  return { tasks, ...useTaskCompletion({ tasks, service: { save } as never, reload, patchTask }) };
 }) };
}
beforeEach(() => { mockToast.mockReset(); mockCelebrate.mockReset(); });

test('ticking a task shows it done before the save finishes and offers Undo', async () => {
 let finish!: () => void; const save = jest.fn(() => new Promise<void>((done) => { finish = done; }));
 const { result, reload } = await setup([base('a'), base('b')], save);
 await act(async () => { result.current.toggle(result.current.tasks[0]!); });
 expect(result.current.tasks[0]!.status).toBe('completed');
 expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ actionLabel: 'Undo' }));
 await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', status: 'completed' }), 1));
 await act(async () => { finish(); });
 await waitFor(() => expect(result.current.tasks[0]!.version).toBe(2));
 expect(reload).toHaveBeenCalled();
});

test('Undo saves the previous status with the version from the first save', async () => {
 const save = jest.fn(async () => {});
 const { result } = await setup([base('a'), base('b')], save);
 await act(async () => { result.current.toggle(result.current.tasks[0]!); });
 const undo = mockToast.mock.calls[0]![0].onAction as () => void;
 await waitFor(() => expect(result.current.tasks[0]!.version).toBe(2));
 await act(async () => { undo(); });
 await waitFor(() => expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'not_started' }), 2));
 expect(result.current.tasks[0]!.status).toBe('not_started');
});

test('a failed save puts the task back and explains why', async () => {
 const save = jest.fn(async () => { throw { code: '40001' }; });
 const { result } = await setup([base('a'), base('b')], save);
 await act(async () => { result.current.toggle(result.current.tasks[0]!); });
 await waitFor(() => expect(result.current.tasks[0]!.status).toBe('not_started'));
 expect(mockToast).toHaveBeenLastCalledWith(expect.objectContaining({ tone: 'error' }));
});

test('finishing the last open task of a ceremony celebrates once', async () => {
 const save = jest.fn(async () => {});
 const link = { task_ceremonies: [{ ceremony_id: 'c1' }] };
 const { result } = await setup([base('a', { ...link, status: 'completed' }), base('b', link), base('c')], save);
 await act(async () => { result.current.toggle(result.current.tasks[1]!); });
 expect(mockCelebrate).toHaveBeenCalledTimes(1);
 expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Everything for Haldi is done.' }));
});
