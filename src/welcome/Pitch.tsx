import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts } from '../theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];
export const promises: { icon: IconName; title: string; body: string }[] = [
 { icon: 'sparkles-outline', title: 'A plan in minutes', body: 'Tell us your date, city and functions. Wedflow suggests the tasks and deadlines; you review before anything is saved.' },
 { icon: 'calendar-outline', title: 'Every function on one timeline', body: 'Haldi, mehendi, sangeet, pheras, reception. See what is left for each one at a glance.' },
 { icon: 'people-outline', title: 'Both families, one plan', body: 'Invite relatives with their own login. Shared items stay shared; family-only items stay private.' },
];
export const steps = ['Create your wedding', 'Review your suggested plan', 'Invite your family'];

// The "what is this?" answer for first-time visitors. Shown beside the sign-in form.
export function Pitch({ compact = false }: { compact?: boolean }) {
 return <View style={[p.panel, compact && p.compactPanel]}>
  <View style={p.brandRow}><View style={p.logo}><Ionicons name="heart" color={colors.primary} size={18} /></View><Text style={p.brand}>Wedflow</Text></View>
  <Text accessibilityRole="header" style={[p.headline, compact && { fontSize: 28, lineHeight: 36 }]}>Plan your wedding together, without the chaos.</Text>
  <Text style={p.lead}>One shared planner for Indian weddings: your tasks, your ceremonies and everyone helping, in one calm place.</Text>
  <View style={{ gap: compact ? 12 : 18 }}>{promises.map((item) => <View key={item.title} style={p.promise}>
   <View style={p.icon}><Ionicons name={item.icon} size={20} color={colors.onPrimary} /></View>
   <View style={{ flex: 1, gap: 2 }}><Text style={p.promiseTitle}>{item.title}</Text>{compact ? null : <Text style={p.promiseBody}>{item.body}</Text>}</View>
  </View>)}</View>
  {compact ? null : <View style={p.how}><Text style={p.howLabel}>HOW IT WORKS</Text>
   <View style={p.stepRow}>{steps.map((s, i) => <View key={s} style={p.step}><Text style={p.stepNum}>{i + 1}</Text><Text style={p.stepText}>{s}</Text></View>)}</View></View>}
  <Pressable accessibilityRole="link" accessibilityLabel="See a sample wedding" onPress={() => router.push('/demo')} style={({ pressed }) => [p.demo, pressed && { opacity: 0.75 }]}>
   <Ionicons name="eye-outline" size={18} color={colors.primary} /><Text style={p.demoText}>See a sample wedding first</Text><Ionicons name="arrow-forward" size={16} color={colors.primary} />
  </Pressable>
 </View>;
}
const p = StyleSheet.create({
 panel: { backgroundColor: colors.primary, borderRadius: 24, padding: 36, gap: 22, flex: 1 },
 compactPanel: { padding: 22, gap: 16, borderRadius: 20 },
 brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
 logo: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.onPrimary, alignItems: 'center', justifyContent: 'center' },
 brand: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: 18 },
 headline: { color: colors.onPrimary, fontFamily: fonts.display, fontSize: 38, lineHeight: 46 },
 lead: { color: colors.onPrimary, opacity: 0.92, fontFamily: fonts.body, fontSize: 15, lineHeight: 24 },
 promise: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
 icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
 promiseTitle: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, paddingTop: 7 },
 promiseBody: { color: colors.onPrimary, opacity: 0.85, fontFamily: fonts.body, fontSize: 13, lineHeight: 20 },
 how: { gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 18 },
 howLabel: { color: colors.marigold, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.6 },
 stepRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
 step: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
 stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.marigold, color: colors.text, textAlign: 'center', lineHeight: 24, fontFamily: fonts.semibold, fontSize: 12, overflow: 'hidden' },
 stepText: { color: colors.onPrimary, fontFamily: fonts.medium, fontSize: 13 },
 demo: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: colors.onPrimary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11, minHeight: 44 },
 demoText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 14 },
});
