import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Body, Button, Card, Screen } from '../src/components/ui';
import { Badge, Section, ds } from '../src/components/design';
import { CountdownRing } from '../src/planning/CountdownRing';
import { CheckCircle } from '../src/planning/CheckCircle';
import { useAuth } from '../src/auth/AuthProvider';
import { SAMPLE_NOTICE, sample } from '../src/demo/sample';
import { steps } from '../src/welcome/Pitch';
import { colors, fonts } from '../src/theme/tokens';

// A read-only tour of what a planned wedding looks like. All data is local sample data; ticks reset on reload.
export default function Demo() {
 const { session } = useAuth(); const { width } = useWindowDimensions(); const wide = width >= 960;
 const [ticked, setTicked] = useState<string[]>([]);
 const start = () => router.replace(session ? '/' : '/auth/register');
 const done = sample.done + ticked.length;
 return <Screen wide>
  <View accessibilityRole="alert" style={d.banner}><Ionicons name="eye-outline" size={18} color={colors.accent} /><Text style={d.bannerText}>{SAMPLE_NOTICE}</Text></View>
  <View style={{ gap: 6 }}><Text style={d.eyebrow}>A TOUR OF WEDFLOW</Text><Text accessibilityRole="header" style={d.h1}>This is what a planned wedding looks like.</Text>
   <Body>Your home screen shows the countdown, the few things that need you next, and how every function is going. Try ticking a task.</Body></View>
  <View style={[d.grid, wide && { flexDirection: 'row' }]}>
   <View style={{ flex: 1.3, gap: 16, width: '100%' }}>
    <View style={d.hero}><CountdownRing days={sample.daysToGo} progress={done / sample.total} />
     <View style={{ flex: 1, gap: 6 }}><Text style={d.heroMeta}>{sample.couple} · {sample.date} · {sample.city}</Text>
      <Text style={d.heroTitle}>{done} of {sample.total} tasks done</Text><Text style={d.heroMeta}>Suggested plan, adjusted by the family</Text></View></View>
    <Section title="Your next small steps" detail="1 needs attention" />
    <View style={{ gap: 8 }}>{sample.tasks.map((t) => { const isDone = ticked.includes(t.id);
     return <View key={t.id} style={d.row}><CheckCircle done={isDone} label={`${isDone ? 'Reopen' : 'Complete'} ${t.title} (sample)`} onPress={() => setTicked((all) => isDone ? all.filter((x) => x !== t.id) : [...all, t.id])} />
      <View style={{ flex: 1, gap: 3, paddingVertical: 8 }}><Text style={[d.task, isDone && { color: colors.muted, textDecorationLine: 'line-through' }]}>{t.title}</Text>
       <Text style={[ds.meta, t.late && !isDone && { color: colors.error }]}>{t.meta}</Text></View>
      <View><Badge tone="warm">{t.owner}</Badge></View></View>; })}</View>
    <Section title="Ceremonies" detail="5 functions over 4 days" />
    <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
     {sample.ceremonies.map((c, i) => <View key={c.title} style={[d.ceremony, { backgroundColor: i % 2 ? colors.primarySoft : colors.goldSoft }]}>
      <Text style={[d.cerDate, { color: i % 2 ? colors.primary : colors.accent }]}>{c.date}</Text><Text style={d.task}>{c.title}</Text><Text style={ds.meta}>{c.open} open tasks</Text></View>)}
    </ScrollView>
   </View>
   <View style={{ flex: 1, gap: 16, width: '100%' }}>
    <Card><Section title="Who’s helping" detail="2 families" />
     {sample.people.map((p) => <View key={p.name} style={d.person}><View style={d.avatar}><Text style={d.avatarText}>{p.name[0]}</Text></View>
      <View style={{ flex: 1 }}><Text style={d.task}>{p.name}</Text><Text style={ds.meta}>{p.side}</Text></View><Badge>{p.role}</Badge></View>)}
     <Body>Everyone signs in with their own account. Each family can keep some ceremonies and tasks private.</Body></Card>
    <Card style={{ backgroundColor: colors.warm }}><Section title="Your version takes about 5 minutes" />
     {steps.map((s, i) => <View key={s} style={d.person}><View style={[d.avatar, { backgroundColor: colors.marigold }]}><Text style={[d.avatarText, { color: colors.text }]}>{i + 1}</Text></View><Text style={d.task}>{s}</Text></View>)}
     <Button title={session ? 'Go to my wedding' : 'Start planning my wedding'} onPress={start} />
     {session ? null : <Button secondary title="I already have an account" onPress={() => router.replace('/auth/sign-in')} />}
    </Card>
   </View>
  </View>
 </Screen>;
}
const d = StyleSheet.create({
 banner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.goldSoft, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.marigold },
 bannerText: { flex: 1, color: colors.accent, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 20 },
 eyebrow: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.6 },
 h1: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, color: colors.text },
 grid: { gap: 20, alignItems: 'flex-start' },
 hero: { backgroundColor: colors.primary, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 18 },
 heroMeta: { color: colors.onPrimary, opacity: 0.9, fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 },
 heroTitle: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: 20, lineHeight: 27 },
 row: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingLeft: 4, paddingRight: 12 },
 task: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.text, flexShrink: 1 },
 ceremony: { minWidth: 128, borderRadius: 14, padding: 12, gap: 4 },
 cerDate: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16 },
 person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
 avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
 avatarText: { fontFamily: fonts.semibold, color: colors.primary, fontSize: 14 },
});
