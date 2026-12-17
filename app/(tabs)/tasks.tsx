import { GuidedPlanner } from '../../src/planning/GuidedPlanner';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { Body, Button, Card, Field, Heading, Notice, Screen } from '../../src/components/ui';
import { useWedding } from '../../src/wedding/WeddingProvider';
import { Choice } from '../../src/wedding/Choice';
import { parseIndianDate, todayIndia } from '../../src/wedding/validation';
import { statuses, labelStatus, type Task } from '../../src/planning/models';
import { usePlanning } from '../../src/planning/usePlanning';
import { activeTask } from '../../src/planning/templates';
import { TaskForm } from '../../src/planning/TaskForm';
import { TaskCard } from '../../src/planning/TaskCard';
import { PlanPreview } from '../../src/planning/PlanPreview';
import { useTaskCompletion } from '../../src/planning/useTaskCompletion';
import { QuickAdd } from '../../src/planning/QuickAdd';
import { TaskListSkeleton } from '../../src/components/Skeleton';
import { Chip, Section, Segmented } from '../../src/components/design';

function TasksContent() {
 const { spaces, ceremonies } = useWedding(); const { session } = useAuth();
 const { tasks, loading, error, reload, service, patchTask } = usePlanning();
 const { toggle } = useTaskCompletion({ tasks, service, reload, patchTask });
 const params = useLocalSearchParams<{ plan?: string; task?: string }>();
 const [mode, setMode] = useState<'list' | 'new' | 'plan' | 'guided'>(params.plan === 'generate' ? 'guided' : 'list'); const [editing, setEditing] = useState<Task | null>(null);
 const [filters, setFilters] = useState(false), [options, setOptions] = useState(false);
 const [query, setQuery] = useState(''), [filter, setFilter] = useState('active'), [category, setCategory] = useState('all'), [ceremony, setCeremony] = useState('all');
 const [workspace, setWorkspace] = useState(spaces.find((s) => s.can_edit && s.kind === 'family')?.id ?? spaces.find((s) => s.can_edit)?.id ?? '');
 const [today, setToday] = useState(() => parseIndianDate(todayIndia())!);
 useFocusEffect(useCallback(() => { setToday(parseIndianDate(todayIndia())!); }, []));
 const filtered = tasks.filter((t) => (!query || `${t.title} ${t.category} ${t.notes}`.toLowerCase().includes(query.toLowerCase())) &&
  (filter === 'all' || (filter === 'active' ? activeTask(t) : filter === 'overdue' ? activeTask(t) && !!t.due_date && t.due_date < today : filter === 'mine' ? t.owner_id === session?.user.id && activeTask(t) : t.status === filter)) &&
  (category === 'all' || t.category === category) && (ceremony === 'all' || t.task_ceremonies.some((c) => c.ceremony_id === ceremony)));
 const requested = params.task ? tasks.find((t) => t.id === params.task) : null;
 const activeEditing = editing ?? (requested && spaces.some((s) => s.id === requested.workspace_id && s.can_edit) ? requested : null);
 function done() { router.setParams({ plan: '', task: '' }); setMode('list'); setEditing(null); void reload(); }
 const tools = <>
  {spaces.some((s) => s.can_edit) ? <>
     <Button secondary={tasks.length > 0} title={tasks.length ? 'Regenerate suggested plan' : 'Get my suggested plan'} onPress={() => setMode('guided')} />
     <Button secondary title="Add a task with full details" onPress={() => setMode('new')} />
     <Button secondary title={options ? "Hide template editor" : "Pick tasks from a template instead"} onPress={() => setOptions(!options)} />
     {options ? <><Choice label="Manual starter-plan destination" value={workspace} options={spaces.filter((s) => s.can_edit).map((s) => ({ value: s.id, label: s.name }))} onChange={setWorkspace} />
     <Button secondary title="Use the manual template editor" disabled={!workspace} onPress={() => setMode('plan')} /></> : null}
    </> : <Notice>You have view-only access.</Notice>}
 </>;
 return <>
  {loading ? <TaskListSkeleton label="Loading your task plan" /> : error ? <Notice error>{error}</Notice> : service ? <>
   {mode === 'new' || activeEditing ? <TaskForm key={activeEditing?.id ?? 'new'} task={activeEditing ?? undefined} service={service} onDone={done} />
    : mode === 'guided' ? <GuidedPlanner tasks={tasks} service={service} onDone={done} /> : mode === 'plan' ? <PlanPreview workspace={workspace} tasks={tasks} service={service} onDone={done} /> : <>
    {!tasks.length ? <><Card><Body>You have no tasks yet. The quickest start is a suggested plan: Wedflow proposes tasks and deadlines from your wedding details, and you choose which to keep.</Body></Card>{tools}</> : <Body>{tasks.filter((t) => t.status === 'completed').length} done · {tasks.filter(activeTask).length} to do</Body>}
    {tasks.length ? <>
    <Segmented label="Show tasks" value={['active','mine','overdue','completed'].includes(filter) ? filter : ''} onChange={setFilter}
     options={[{ value: 'active', label: 'Active' }, { value: 'mine', label: 'Mine' }, { value: 'overdue', label: 'Overdue' }, { value: 'completed', label: 'Done' }]} />
    <Field label="Search tasks" value={query} onChangeText={setQuery} placeholder="Try “venue” or “photographer”" />
    <View style={{ flexDirection: 'row' }}><Chip icon="options-outline" selected={filters} title="Filter by category or ceremony" onPress={() => setFilters(!filters)} /></View>
    {filters ? <><Choice label="Show tasks" value={filter} options={[{ value: 'active', label: 'Active' }, { value: 'mine', label: 'Assigned to me' }, { value: 'overdue', label: 'Overdue' }, { value: 'all', label: 'All, including archived' }, ...statuses.map((s) => ({ value: s, label: labelStatus(s) }))]} onChange={setFilter} />
    <Choice label="Category filter" value={category} options={[{ value: 'all', label: 'All categories' }, ...Array.from(new Set(tasks.map((t) => t.category))).sort().map((c) => ({ value: c, label: c }))]} onChange={setCategory} />
    {ceremonies.length ? <Choice label="Ceremony filter" value={ceremony} options={[{ value: 'all', label: 'All ceremonies' }, ...ceremonies.map((c) => ({ value: c.id, label: c.title }))]} onChange={setCeremony} /> : null}</> : null}
    {!filtered.length ? <Notice>No tasks match this view.</Notice> : <View style={{ gap: 8 }}>{filtered.map((task) => <TaskCard key={task.id} task={task} service={service} today={today} onToggle={toggle} initiallyOpen={task.id === params.task} onEdit={() => setEditing(task)} />)}</View>}
    <Section title="More ways to add tasks" />{tools}
    </> : null}
    <QuickAdd service={service} onAdded={() => { void reload(); }} />
   </>}
  </> : null}
  <View style={{ height: 64 }} />
 </>;
}
export default function Tasks() {
 const { wedding, loading, error, reload } = useWedding();
 useFocusEffect(useCallback(() => { void reload(); }, [reload]));
 return <Screen wide><Heading compact title="Tasks" subtitle="Everything that needs doing, who is doing it, and by when. Tick a task when it is done." />
  {loading ? <TaskListSkeleton label="Loading wedding" /> : error ? <Notice error>{error}</Notice> : wedding ? <TasksContent key={wedding.id} /> : <Notice>Create or join a wedding in Home first.</Notice>}
 </Screen>;
}
