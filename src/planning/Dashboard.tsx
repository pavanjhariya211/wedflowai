import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Body, Button, Card, Notice } from '../components/ui';
import { Badge, Section, ds } from '../components/design';
import { DashboardSkeleton } from '../components/Skeleton';
import { CountdownRing } from './CountdownRing';
import { CheckCircle } from './CheckCircle';
import { useTaskCompletion } from './useTaskCompletion';
import { QuickAdd } from './QuickAdd';
import { SetupGuide, setupSteps } from './SetupGuide';
import { useAuth } from '../auth/AuthProvider';
import { colors, fonts } from '../theme/tokens';
import { useWedding } from '../wedding/WeddingProvider';
import { indianDate, parseIndianDate, todayIndia } from '../wedding/validation';
import { usePlanning } from './usePlanning';
import { activeTask } from './templates';
import { daysBetween, needsAttention } from './generator';

export function Dashboard() {
 const { wedding, ceremonies, spaces, members, invitations } = useWedding(); const { session } = useAuth();
 const { tasks, loading, error, reload, service, patchTask } = usePlanning();
 const { toggle } = useTaskCompletion({ tasks, service, reload, patchTask });
 const [today,setToday] = useState(() => parseIndianDate(todayIndia())!);
 // Keep ticked tasks in place (shown as done) until the next visit, so the list doesn't jump under your finger.
 const [frozen,setFrozen] = useState<string[] | null>(null);
 useFocusEffect(useCallback(() => { setToday(parseIndianDate(todayIndia())!); setFrozen(null); }, []));
 if (!wedding) return null;
 const days = daysBetween(today,wedding.main_date);
 const attention = needsAttention(tasks,today);
 const retained = tasks.filter(t => !['cancelled','archived'].includes(t.status));
 const completed = retained.filter(t => t.status === 'completed').length;
 const upcoming = tasks.filter(activeTask).sort((a,b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
 const ranked = [...attention.map(a=>a.task),...upcoming.filter(t=>!attention.some(a=>a.task.id===t.id))].slice(0,3);
 const priorities = frozen ? frozen.map(id => tasks.find(t => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t) : ranked;
 const events = ceremonies.filter(c=>c.end_date>=today).slice(0,3);
 const others = new Set(members.filter(m => m.user_id !== session?.user.id).map(m => m.user_id)).size + invitations.filter(i => !i.revoked_at).length;
 const steps = setupSteps({ tasks: tasks.length, ceremonies: ceremonies.length, people: others, canInvite: spaces.some(s => s.can_manage || s.bootstrap) });
 const guiding = steps.some(s => !s.done);
 const todayKey = todayIndia().split('/').reverse().join('-');
 return <>
  {loading ? <DashboardSkeleton /> : error ? <Notice error>{error}</Notice> : <>
   <View style={d.hero}>
    <CountdownRing days={days} progress={retained.length ? completed/retained.length : 0} />
    <View style={{flex:1,gap:6}}>
     <Text style={d.heroMeta}>{wedding.title} · {indianDate(wedding.main_date)}{wedding.city ? ` · ${wedding.city}` : ''}</Text>
     <Text style={d.heroTitle}>{retained.length ? `${completed} of ${retained.length} tasks done` : 'Your plan starts here'}</Text>
     {attention.length ? <Text style={d.heroMeta}>{attention.length} need{attention.length === 1 ? 's' : ''} attention</Text> : null}
    </View>
   </View>
   <SetupGuide steps={steps} weddingId={wedding.id} />
   {!tasks.length && guiding ? null : <>
   <Section title={priorities.length ? 'Your next small steps' : 'A little breathing room'} detail={attention.length ? `${attention.length} need attention` : undefined}/>
   {!tasks.length ? <Card><Ionicons name="sparkles-outline" color={colors.primary} size={26}/><Text style={d.title}>A plan that starts with you.</Text><Body>Share a few details. Review your suggested tasks and dates before saving.</Body></Card> : !priorities.length ? <Card><Body>No active tasks need your attention. You can review completed work in your plan.</Body></Card> : <View style={{gap:8}}>{priorities.map(task => {
    const issue=attention.find(a=>a.task.id===task.id); const done = task.status === 'completed';
    const editable = spaces.some(s => s.id === task.workspace_id && s.can_edit);
    const late = !done && !!task.due_date && task.due_date < todayKey;
    return <View key={task.id} style={d.row}>
     {editable ? <CheckCircle done={done} label={done ? `Reopen ${task.title}` : `Complete ${task.title}`} onPress={() => { if (!frozen) setFrozen(priorities.map(t => t.id)); toggle(task); }} /> : <View style={{width:8}}/>}
     <Pressable accessibilityRole="button" accessibilityLabel={`Open ${task.title}`} onPress={()=>router.push({pathname:'/tasks',params:{task:task.id}})} style={({pressed}) => [d.rowMain, pressed && {opacity:0.7}]}>
      <View style={{flex:1,gap:3}}>
       <Text style={[d.task, done && {color:colors.muted,textDecorationLine:'line-through'}]}>{task.title}</Text>
       <Text style={[ds.meta, late && {color:colors.error}]}>{issue && !done ? issue.reason : `${task.due_date ? indianDate(task.due_date) : 'No deadline yet'} · ${task.category}`}</Text>
      </View>
      {task.personal ? <Badge icon="lock-closed-outline" tone="warm">Only you</Badge> : null}
      <Ionicons name="chevron-forward" size={20} color={colors.primary}/>
     </Pressable>
    </View>;
   })}</View>}
   <Button secondary title={tasks.length ? 'See all tasks' : 'Create my guided plan'} onPress={()=>router.push(tasks.length ? '/tasks' : {pathname:'/tasks',params:{plan:'generate'}})}/>
   </>}
   <Section title="Ceremonies" detail={events.length ? undefined : 'None upcoming'}/>
   {events.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingBottom:4}}>
    {events.map((c,i)=>{ const open = tasks.filter(t => t.status !== 'completed' && t.task_ceremonies.some(l => l.ceremony_id === c.id) && !['cancelled','archived'].includes(t.status)).length;
     return <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.title}, ${indianDate(c.start_date)}, ${open ? `${open} open tasks` : 'all done'}`} onPress={()=>router.push('/timeline')}
      style={({pressed}) => [d.ceremony, {backgroundColor: i % 2 ? colors.primarySoft : colors.goldSoft}, pressed && {opacity:0.7}]}>
      <Text style={[d.cerDate, {color: i % 2 ? colors.primary : colors.accent}]}>{indianDate(c.start_date)}</Text>
      <Text style={d.task} numberOfLines={1}>{c.title}</Text>
      <Text style={ds.meta}>{open ? `${open} open task${open === 1 ? '' : 's'}` : 'All done'}</Text>
     </Pressable>; })}
   </ScrollView> : guiding ? <Body>Your ceremonies will appear here once you add them.</Body> : <Button secondary title="Add ceremonies" onPress={()=>router.push('/timeline')}/>}
   <View style={{height:64}}/>
   <QuickAdd service={service} onAdded={() => { void reload(); }} />
  </>}
 </>;
}
const d=StyleSheet.create({hero:{backgroundColor:colors.primary,borderRadius:20,padding:18,flexDirection:'row',alignItems:'center',gap:18},heroMeta:{color:colors.onPrimary,opacity:0.9,fontFamily:fonts.medium,fontSize:12,lineHeight:18},heroTitle:{color:colors.onPrimary,fontFamily:fonts.semibold,fontSize:20,lineHeight:27},row:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:14,paddingVertical:6,paddingLeft:4,paddingRight:12},rowMain:{flex:1,flexDirection:'row',alignItems:'center',gap:10,minHeight:52,paddingVertical:4},ceremony:{minWidth:136,maxWidth:200,borderRadius:14,padding:12,gap:4},cerDate:{fontFamily:fonts.semibold,fontSize:11,lineHeight:16},title:{fontFamily:fonts.semibold,fontSize:23,lineHeight:32,color:colors.text,flexShrink:1},task:{fontFamily:fonts.semibold,fontSize:16,lineHeight:24,color:colors.text}});
