import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '../auth/AuthProvider';
import { Button, Field, Notice } from '../components/ui';
import { Chip } from '../components/design';
import { useSetFloatingAction, useToast } from '../components/Toast';
import { useReducedMotion } from '../components/motion';
import { colors, fonts } from '../theme/tokens';
import { useWedding } from '../wedding/WeddingProvider';
import { parseIndianDate, todayIndia, weddingError } from '../wedding/validation';
import type { TaskInput } from './models';
import type { createPlanningService } from './service';
import { validateTask } from './templates';

const plusDays = (iso: string, days: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const WHEN = [{ key: 'week', label: 'This week', days: 7 }, { key: 'month', label: 'This month', days: 30 }, { key: 'none', label: 'No date', days: 0 }] as const;

// Floating "+ Add task" button and a short sheet for the common case. The full form stays in Plan for everything else.
export function QuickAdd({ service, onAdded }: { service: ReturnType<typeof createPlanningService> | null; onAdded: () => void }) {
 const { session } = useAuth(); const { spaces, members } = useWedding(); const toast = useToast();
 const reduced = useReducedMotion(); const { bottom } = useSafeAreaInsets(); const setFloating = useSetFloatingAction();
 const editable = spaces.filter((s) => s.can_edit);
 const workspace = editable.find((s) => s.kind === 'family')?.id ?? editable[0]?.id ?? '';
 const [open, setOpen] = useState(false), [title, setTitle] = useState(''), [when, setWhen] = useState<typeof WHEN[number]['key']>('week');
 const [owner, setOwner] = useState(session?.user.id ?? ''), [failure, setFailure] = useState(''), [busy, setBusy] = useState(false);
 const locked = useRef(false);
 const ready = !!service && !!session && !!workspace;
 useFocusEffect(useCallback(() => {
  if (!ready) return;
  setFloating(<Pressable accessibilityRole="button" accessibilityLabel="Quick add a task" onPress={() => setOpen(true)} style={({ pressed }) => [q.fab, pressed && { transform: [{ scale: 0.96 }] }]}>
   <Text style={q.fabText}>+ Add task</Text></Pressable>);
  return () => setFloating(null);
 }, [ready, setFloating]));
 if (!ready || !service || !session) return null;
 const scope = spaces.find((s) => s.id === workspace);
 const owners = members.filter((m) => m.role !== 'viewer' && (scope?.kind === 'shared' || m.workspace_id === workspace))
  .filter((m, i, all) => all.findIndex((n) => n.user_id === m.user_id) === i).slice(0, 4);
 function close() { setOpen(false); setFailure(''); }
 async function save() {
  if (locked.current || !service || !session) return;
  const today = parseIndianDate(todayIndia())!; const days = WHEN.find((w) => w.key === when)!.days;
  const task: TaskInput = { id: randomUUID(), workspace_id: workspace, title: title.trim(), category: 'General', notes: '', owner_id: owner || session.user.id, personal: false,
   planned_start: null, due_date: days ? plusDays(today, days) : null, status: 'not_started', priority: 'normal', date_kind: 'planned', template_key: null, ceremony_ids: [] };
  const error = validateTask(task); setFailure(error); if (error) return;
  locked.current = true; setBusy(true);
  try { await service.save(task, null); toast({ message: `Added: ${task.title}` }); setTitle(''); setWhen('week'); setOpen(false); onAdded(); }
  catch (e) { setFailure(weddingError(e)); }
  finally { locked.current = false; setBusy(false); }
 }
 return <>
  <Modal visible={open} transparent animationType={reduced ? 'none' : 'slide'} onRequestClose={close}>
   <View style={q.backdrop}>
    <Pressable accessibilityRole="button" accessibilityLabel="Close without saving" style={{ flex: 1 }} onPress={close} />
    <View accessibilityViewIsModal style={[q.sheet, { paddingBottom: 24 + bottom }]}>
     <View style={q.handle} />
     <Text accessibilityRole="header" style={q.heading}>Add a task</Text>
     <Field label="What needs doing?" value={title} onChangeText={setTitle} autoFocus maxLength={160} returnKeyType="done" onSubmitEditing={() => { void save(); }} />
     <Text style={q.label}>When</Text>
     <View style={q.row}>{WHEN.map((w) => <Chip key={w.key} title={w.label} selected={when === w.key} onPress={() => setWhen(w.key)} />)}</View>
     {owners.length > 1 ? <><Text style={q.label}>Who</Text>
      <View style={q.row}>{owners.map((m) => <Chip key={m.user_id} title={m.user_id === session.user.id ? 'Me' : m.profiles.display_name} selected={owner === m.user_id} onPress={() => setOwner(m.user_id)} />)}</View></> : null}
     {failure ? <Notice error>{failure}</Notice> : null}
     <Button title="Save task" busy={busy} disabled={!title.trim()} onPress={() => { void save(); }} />
     <Button secondary title="Cancel" onPress={close} />
    </View>
   </View>
  </Modal>
 </>;
}
const q = StyleSheet.create({
 fab: { height: 52, paddingHorizontal: 20, borderRadius: 26, backgroundColor: colors.marigold, alignItems: 'center', justifyContent: 'center', zIndex: 5, shadowColor: colors.primary, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
 fabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
 backdrop: { flex: 1, backgroundColor: 'rgba(42,26,20,0.45)', justifyContent: 'flex-end' },
 sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 10, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
 handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
 heading: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
 label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
 row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
