import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Progress } from '../components/design';
import { colors, fonts } from '../theme/tokens';

export type SetupStep = { key: string; title: string; detail: string; done: boolean; action: string; go: () => void };
// Builds the first-run checklist from real data only, so it disappears on its own once everything is set up.
export function setupSteps({ tasks, ceremonies, people, canInvite }: { tasks: number; ceremonies: number; people: number; canInvite: boolean }): SetupStep[] {
 return [
  { key: 'wedding', title: 'Create your wedding', detail: 'Date, city and family setup', done: true, action: '', go: () => undefined },
  { key: 'plan', title: 'Get your suggested plan', detail: 'Wedflow proposes tasks and dates. You review before saving.', done: tasks > 0, action: 'Start', go: () => router.push({ pathname: '/tasks', params: { plan: 'generate' } }) },
  { key: 'ceremonies', title: 'Add your ceremonies', detail: 'Mehendi, haldi, sangeet... only the ones you are having.', done: ceremonies > 0, action: 'Add', go: () => router.push('/timeline') },
  ...(canInvite ? [{ key: 'family', title: 'Invite your family', detail: 'Each person gets their own login.', done: people > 0, action: 'Invite', go: () => router.push('/family') }] : []),
 ];
}
const HIDDEN_KEY = 'wedflow.setupGuideHidden';
const storage = () => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
export function SetupGuide({ steps, weddingId }: { steps: SetupStep[]; weddingId: string }) {
 const [hidden, setHidden] = useState(() => storage()?.getItem(HIDDEN_KEY) === weddingId);
 const done = steps.filter((s) => s.done).length;
 if (done === steps.length || hidden) return null;
 const next = steps.find((s) => !s.done)!;
 const finished = steps.filter((s) => s.done);
 const hide = () => { storage()?.setItem(HIDDEN_KEY, weddingId); setHidden(true); };
 return <View style={g.card} accessibilityLabel={`Getting started, ${done} of ${steps.length} steps done`}>
  <View style={g.head}><Text accessibilityRole="header" style={g.title}>Getting started</Text><Text style={g.count}>{done} of {steps.length} done</Text></View>
  <Progress value={Math.round(done / steps.length * 100)} label="Setup progress" />
  {finished.length ? <View style={g.doneRow}>{finished.map((s) => <View key={s.key} style={g.doneItem}><Ionicons name="checkmark-circle" size={16} color={colors.primary} /><Text style={g.doneText}>{s.title}</Text></View>)}</View> : null}
  {steps.filter((s) => !s.done).map((s) => { const isNext = s === next;
   return <View key={s.key} style={[g.row, isNext && g.nextRow]}>
    <Ionicons name={s.done ? 'checkmark-circle' : isNext ? 'ellipse' : 'ellipse-outline'} size={24} color={s.done ? colors.primary : isNext ? colors.marigold : colors.border} />
    <View style={{ flex: 1, gap: 2 }}><Text style={[g.step, s.done && { color: colors.muted, textDecorationLine: 'line-through' }]}>{s.title}</Text>{s.done ? null : <Text style={g.detail}>{s.detail}</Text>}</View>
    {s.done ? null : <Pressable accessibilityRole="button" accessibilityLabel={`${s.action}: ${s.title}`} onPress={s.go} style={({ pressed }) => [g.action, isNext && g.primary, pressed && { opacity: 0.7 }]}>
     <Text style={[g.actionText, isNext && { color: colors.onPrimary }]}>{s.action}</Text></Pressable>}
   </View>; })}
  {steps.some((s) => s.key === 'plan' && s.done) ? <Pressable accessibilityRole="button" accessibilityLabel="Hide getting started" onPress={hide} hitSlop={8} style={{ alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' }}><Text style={g.hide}>Hide this for now</Text></Pressable> : null}
 </View>;
}
const g = StyleSheet.create({
 card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.marigold, padding: 18, gap: 12 },
 head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
 title: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text }, count: { fontFamily: fonts.medium, fontSize: 12, color: colors.accent },
 row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12 }, nextRow: { backgroundColor: colors.goldSoft },
 step: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.text }, detail: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.muted },
 action: { minHeight: 40, minWidth: 72, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
 doneRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, doneItem: { flexDirection: 'row', alignItems: 'center', gap: 5 }, doneText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
 hide: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, textDecorationLine: 'underline' },
 primary: { backgroundColor: colors.primary, borderColor: colors.primary }, actionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
});
