import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, ds } from '../components/design';
import { colors, fonts } from '../theme/tokens';
import { useState, useRef } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { Body, Button, Card, Notice } from '../components/ui';
import { useWedding } from '../wedding/WeddingProvider';
import { indianDate, weddingError } from '../wedding/validation';
import { labelStatus, type Task, type TaskHistory } from './models';
import type { createPlanningService } from './service';
import { CheckCircle } from './CheckCircle';

// One line per task: tick circle, title, due date, owner. Tap the row for the full card.
export function TaskCard({ task, service, onEdit, onToggle, today, initiallyOpen = false }: { task: Task; service: ReturnType<typeof createPlanningService>; onEdit?: () => void; onToggle: (task: Task) => void; today?: string; initiallyOpen?: boolean }) {
 const { session } = useAuth(); const { spaces, members, ceremonies } = useWedding();
 const [open, setOpen] = useState(initiallyOpen);
 const [history, setHistory] = useState<TaskHistory[] | null>(null), [failure, setFailure] = useState('');
 const [busy, setBusy] = useState(false); const locked = useRef(false);
 const scope = spaces.find((s) => s.id === task.workspace_id);
 const done = task.status === 'completed'; const closed = ['cancelled','archived'].includes(task.status);
 const overdue = !done && !closed && !!today && !!task.due_date && task.due_date < today;
 const ownerName = task.owner_id === session?.user.id ? 'You' : members.find((m) => m.user_id === task.owner_id)?.profiles.display_name ?? 'Member no longer visible';
 const initials = ownerName === 'You' ? 'ME' : ownerName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
 const due = task.due_date ? `${overdue ? 'Overdue · ' : ''}${indianDate(task.due_date)}` : 'No deadline';
 async function loadHistory() {
  if (locked.current) return; locked.current = true; setBusy(true); setFailure('');
  try { setHistory(await service.history(task.id)); } catch (e) { setFailure(weddingError(e)); }
  finally { locked.current = false; setBusy(false); }
 }
 return <View style={[tc.row, open && { borderColor: colors.primary }]}>
  <View style={tc.line}>
   {scope?.can_edit && !closed ? <CheckCircle done={done} label={done ? `Reopen ${task.title}` : `Complete ${task.title}`} onPress={() => onToggle(task)} />
    : <View style={tc.static}><Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={colors.muted} /></View>}
   <Pressable accessibilityRole="button" accessibilityLabel={`${task.title}, ${labelStatus(task.status)}, ${due}, owner ${ownerName}`} accessibilityState={{ expanded: open }} accessibilityHint={open ? 'Hides task details' : 'Shows task details'}
    onPress={() => setOpen(!open)} style={({ pressed }) => [tc.main, pressed && { opacity: 0.7 }]}>
    <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
     <Text numberOfLines={open ? undefined : 2} style={[tc.title, done && tc.doneTitle]}>{task.title}</Text>
     <Text numberOfLines={1} style={[ds.meta, overdue && { color: colors.error }]}>{due} · {task.category}</Text>
    </View>
    {task.personal ? <Ionicons name="lock-closed-outline" size={14} color={colors.muted} accessibilityLabel="Only you" /> : null}
    <View style={tc.owner}><Text style={tc.ownerText}>{initials}</Text></View>
    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.primary} />
   </Pressable>
  </View>
  {open ? <View style={tc.details}>
   <View style={ds.row}>
    <Badge tone={task.date_kind==='confirmed' ? 'sage' : 'gold'} icon="calendar-outline">{task.due_date ? `${task.date_kind==='confirmed' ? 'Confirmed: ' : 'Suggested: '}${indianDate(task.due_date)}` : 'No deadline set'}</Badge>
    <Badge tone={task.status==='blocked' ? 'danger' : 'sage'}>{labelStatus(task.status)}</Badge>
    <Badge tone={task.priority==='high' ? 'danger' : 'warm'}>{task.priority} priority</Badge>
    <Badge icon="lock-closed-outline" tone="warm">{task.personal ? 'Only you' : scope?.name}</Badge>
   </View>
   <Text style={ds.meta}>Owner: {ownerName}</Text>
   {task.planned_start ? <Body>Planned start: {indianDate(task.planned_start)}</Body> : null}
   {task.notes ? <Body>{task.notes}</Body> : <Body>No notes added yet.</Body>}
   {task.task_ceremonies.map((link) => ceremonies.find((c) => c.id === link.ceremony_id)?.title).filter(Boolean).map((title,i) => <Body key={i}>Ceremony: {title}</Body>)}
   {failure ? <Notice error>{failure}</Notice> : null}
   {scope?.can_edit ? (onEdit ? <Button secondary title="Adjust task" accessibilityLabel={`Edit ${task.title}`} disabled={busy} onPress={onEdit} /> : null) : <Body>View-only access</Body>}
   <Button secondary title={history ? 'Hide task history' : 'Show task history'} busy={busy} onPress={() => { if (history) setHistory(null); else void loadHistory(); }} />
   {history?.map((h) => <Card key={h.id}><Body>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(h.created_at))} IST</Body>
    <Body>{h.old_values ? `Updated: ${labelStatus(h.old_values.status)} → ${labelStatus(h.new_values.status)}` : 'Task created'}</Body>
    {h.old_values && h.old_values.due_date !== h.new_values.due_date ? <Body>Deadline: {h.old_values.due_date ? indianDate(h.old_values.due_date) : 'None'} → {h.new_values.due_date ? indianDate(h.new_values.due_date) : 'None'}</Body> : null}
    {h.old_values && h.old_values.title !== h.new_values.title ? <Body>Name: {h.old_values.title} → {h.new_values.title}</Body> : null}
    {h.old_values && h.old_values.owner_id !== h.new_values.owner_id ? <Body>Primary owner changed explicitly</Body> : null}
   </Card>)}
  </View> : null}
 </View>;
}

const tc=StyleSheet.create({
 row:{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:14,paddingVertical:6,paddingLeft:4,paddingRight:12},
 line:{flexDirection:'row',alignItems:'center',gap:4},
 main:{flex:1,flexDirection:'row',alignItems:'center',gap:10,minHeight:52,paddingVertical:4},
 static:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 title:{fontFamily:fonts.semibold,fontSize:15,lineHeight:22,color:colors.text},
 doneTitle:{color:colors.muted,textDecorationLine:'line-through'},
 owner:{width:30,height:30,borderRadius:15,backgroundColor:colors.goldSoft,alignItems:'center',justifyContent:'center'},
 ownerText:{fontFamily:fonts.semibold,fontSize:11,color:colors.accent},
 details:{gap:12,paddingTop:8,paddingBottom:8,paddingLeft:12},
});
