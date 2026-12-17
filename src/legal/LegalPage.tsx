import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Screen } from '../components/ui';
import { colors, fonts } from '../theme/tokens';
import { LEGAL_UPDATED } from './details';
import type { LegalSection } from './content';

// Placeholders («…») are highlighted so a missing detail is obvious on the live page.
export function LegalText({ children, style }: { children: string; style?: object }) {
 const parts = children.split(/(«[^»]+»)/);
 return <Text style={[l.body, style]}>{parts.map((part, i) => part.startsWith('«')
  ? <Text key={i} style={l.placeholder}>{part.slice(1, -1)}</Text> : part)}</Text>;
}

export function LegalPage({ title, intro, summary, sections }: { title: string; intro: string; summary?: string[]; sections: LegalSection[] }) {
 return <Screen>
  <Pressable accessibilityRole="link" onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }} hitSlop={8} style={l.back}>
   <Ionicons name="arrow-back" size={18} color={colors.primary} /><Text style={l.backText}>Back to Wedflow</Text>
  </Pressable>
  <View style={{ gap: 8 }}>
   <Text accessibilityRole="header" style={l.title}>{title}</Text>
   <Text style={l.meta}>Last updated {LEGAL_UPDATED}</Text>
   <LegalText>{intro}</LegalText>
  </View>
  {summary ? <View style={l.summary}><Text style={l.summaryTitle}>In short</Text>
   {summary.map((s) => <View key={s} style={l.bulletRow}><Ionicons name="checkmark-circle" size={18} color={colors.primary} /><LegalText style={{ flex: 1 }}>{s}</LegalText></View>)}</View> : null}
  {sections.map((s, n) => <View key={s.id} nativeID={s.id} style={{ gap: 8 }}>
   <Text accessibilityRole="header" style={l.h2}>{n + 1}. {s.title}</Text>
   {s.paragraphs.map((p) => <LegalText key={p}>{p}</LegalText>)}
   {s.bullets?.map((b) => <View key={b} style={l.bulletRow}><Text style={l.dot}>•</Text><LegalText style={{ flex: 1 }}>{b}</LegalText></View>)}
  </View>)}
 </Screen>;
}

// Footer links to the legal pages, for screens people see before and after signing in.
export function LegalLinks({ center = false }: { center?: boolean }) {
 const link = (label: string, href: '/privacy' | '/terms') => <Pressable accessibilityRole="link" accessibilityLabel={label} hitSlop={8}
  onPress={() => router.push(href)} style={({ pressed }) => [l.link, pressed && { opacity: 0.6 }]}><Text style={l.linkText}>{label}</Text></Pressable>;
 return <View style={[l.links, center && { justifyContent: 'center' }]}>{link('Privacy Policy', '/privacy')}<Text style={l.meta}>·</Text>{link('Terms of Use', '/terms')}</View>;
}

const l = StyleSheet.create({
 back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
 backText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
 title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, color: colors.text },
 h2: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 26, color: colors.text, marginTop: 6 },
 body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.text },
 meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
 placeholder: { backgroundColor: colors.goldSoft, color: colors.accent, fontFamily: fonts.semibold },
 summary: { backgroundColor: colors.primarySoft, borderRadius: 14, padding: 16, gap: 10 },
 summaryTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
 bulletRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
 dot: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.muted },
 links: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
 link: { minHeight: 44, justifyContent: 'center' },
 linkText: { fontFamily: fonts.medium, fontSize: 13, color: colors.primary, textDecorationLine: 'underline' },
});
