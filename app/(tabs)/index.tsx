import { Dashboard } from '../../src/planning/Dashboard';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../src/auth/AuthProvider';
import { friendlyAuthError } from '../../src/auth/errors';
import { Button, Heading, Notice, Screen } from '../../src/components/ui';
import { useWedding } from '../../src/wedding/WeddingProvider';
import { WeddingForm } from '../../src/wedding/WeddingForm';
import { JoinForm } from '../../src/wedding/JoinForm';
import { DashboardSkeleton } from '../../src/components/Skeleton';
import { steps } from '../../src/welcome/Pitch';
import { colors, fonts } from '../../src/theme/tokens';

export default function Home() {
  const { wedding: requestedWedding } = useLocalSearchParams<{wedding?:string}>();
  const { service: auth } = useAuth();
  const { wedding, loading, error, reload } = useWedding();
  const [mode, setMode] = useState<'view' | 'create' | 'join'>('view');
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState('');
  useFocusEffect(useCallback(() => { void reload(requestedWedding).then(() => { if(requestedWedding) router.setParams({wedding:''}); }); }, [reload,requestedWedding]));
  async function signOut() {
    if (!auth || busy) return;
    setBusy(true); setFailure('');
    try { await auth.signOut(); } catch (error) { setFailure(friendlyAuthError(error)); }
    finally { setBusy(false); }
  }
  if (mode === 'create') return <Screen><Heading compact title="Create your wedding" subtitle="Step 1 of 3. You can change any of this later." />
    <WeddingForm onDone={() => { setMode('view'); router.push({ pathname: '/tasks', params: { plan: 'generate' } }); }} onCancel={() => setMode('view')} /></Screen>;
  if (mode === 'join') return <Screen><Heading compact title="Join a wedding" subtitle="Paste the invitation code a family member shared with you." />
    <JoinForm onDone={() => setMode('view')} /><Button secondary title="Back" onPress={() => setMode('view')} /></Screen>;
  return <Screen wide>
    {failure ? <Notice error>{failure}</Notice> : null}
    {loading ? <DashboardSkeleton /> : error ? <><Notice error>{error}</Notice><Button title="Retry connection" onPress={() => { void reload(); }} /></>
      : wedding ? <Dashboard key={wedding.id} /> : <View style={{ gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <Heading compact title="Let’s set up your wedding." subtitle="Three short steps, about five minutes. You’ll end up with a plan your whole family can follow." />
        <View style={h.steps}>{steps.map((s, i) => <View key={s} style={[h.step, i === 0 && h.current]}>
          <Text style={[h.num, i === 0 && h.numCurrent]}>{i + 1}</Text>
          <View style={{ flex: 1 }}><Text style={h.stepTitle}>{s}</Text><Text style={h.stepBody}>{[
            'Your wedding date, city, and whether both families plan together or separately.',
            'Wedflow suggests tasks and deadlines for you. Nothing is saved until you accept.',
            'Send each relative a private link. They sign in with their own account.'][i]}</Text></View>
        </View>)}</View>
        <Button title="Create your wedding" onPress={() => setMode('create')} />
        <Button secondary title="I have an invitation code" onPress={() => setMode('join')} />
        <Pressable accessibilityRole="link" accessibilityLabel="See a sample wedding first" onPress={() => router.push('/demo')} style={({ pressed }) => [h.link, pressed && { opacity: 0.6 }]}>
          <Ionicons name="eye-outline" size={18} color={colors.primary} /><Text style={h.linkText}>Not sure yet? See a sample wedding first</Text></Pressable>
        <Button secondary title="Sign out of this device" busy={busy} onPress={() => { void signOut(); }} />
      </View>}
  </Screen>;
}
const h = StyleSheet.create({
  steps: { gap: 10 },
  step: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'flex-start' },
  current: { borderColor: colors.marigold, backgroundColor: colors.goldSoft },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primarySoft, color: colors.primary, textAlign: 'center', lineHeight: 28, fontFamily: fonts.semibold, fontSize: 13, overflow: 'hidden' },
  numCurrent: { backgroundColor: colors.marigold, color: colors.text },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.text },
  stepBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.muted },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
});
