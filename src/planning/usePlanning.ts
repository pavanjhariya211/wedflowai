import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useWedding } from '../wedding/WeddingProvider';
import { weddingError } from '../wedding/validation';
import type { Task } from './models';
import { createPlanningService } from './service';
import { takePrefetchedTasks } from './prefetch';
import { withTimeout } from '../lib/timeout';

export function usePlanning() {
 const { wedding, error: weddingFailure, loading: weddingLoading } = useWedding();
 const weddingId = wedding?.id;
 const service = useMemo(() => supabase ? createPlanningService(supabase) : null, []);
 const [state, setState] = useState<{ id?: string; tasks: Task[] }>({ tasks: [] });
 const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
 const generation = useRef(0); const loadedFor = useRef<string | undefined>(undefined);
 // Refreshing a plan that is already on screen stays quiet; only the first load shows loading placeholders.
 const reload = useCallback(async () => {
  const run = ++generation.current;
  const first = loadedFor.current !== weddingId;
  if (first) setLoading(true);
  setError('');
  try {
   // A first load can use the read the wedding loader already started; refreshes always read afresh.
   const tasks = weddingId && service ? await ((first ? takePrefetchedTasks(weddingId) : undefined) ?? withTimeout(service.list(weddingId))) : [];
   if (run === generation.current) { setState({ id: weddingId, tasks }); loadedFor.current = weddingId; }
  } catch (e) {
   if (run === generation.current) { setState({ id: weddingId, tasks: [] }); loadedFor.current = undefined; setError(weddingError(e)); }
  } finally { if (run === generation.current) setLoading(false); }
 }, [service, weddingId]);
 useFocusEffect(useCallback(() => { void reload(); return () => { generation.current += 1; }; }, [reload]));
 useEffect(() => () => { generation.current += 1; }, []);
 // Optimistic local change; the next reload replaces it with the saved row.
 const patchTask = useCallback((id: string, patch: Partial<Task>) => {
  setState((current) => current.id === weddingId ? { ...current, tasks: current.tasks.map((t) => t.id === id ? { ...t, ...patch } : t) } : current);
 }, [weddingId]);
 return { tasks: state.id === weddingId && !weddingFailure && !weddingLoading ? state.tasks : [],
  loading: loading || weddingLoading || state.id !== weddingId, error: weddingFailure || error, reload, service, patchTask };
}
