import { TimelineTasks } from '../../src/planning/TimelineTasks';
import { Alert } from '../../src/lib/confirmation';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Heading, Notice, Screen } from '../../src/components/ui';
import { Badge, Chip, Section, ds } from '../../src/components/design';
import { colors, fonts } from '../../src/theme/tokens';
import { useAuth } from '../../src/auth/AuthProvider';
import { useWedding } from '../../src/wedding/WeddingProvider';
import { CeremonyForm } from '../../src/wedding/CeremonyForm';
import type { Ceremony } from '../../src/wedding/models';
import { indianDate, indiaTime, weddingError } from '../../src/wedding/validation';
export default function Timeline() {
  const { session } = useAuth();
  const { wedding, ceremonies, spaces, loading, error, reload, service } = useWedding();
  const [editing, setEditing] = useState<Ceremony | 'new' | null>(null);
  const [failure, setFailure] = useState(''), [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  function remove(c: Ceremony) {
    Alert.alert('Delete ceremony?', `Delete “${c.title}”? This removes the ceremony and records the action in history.`, [
      { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => {
        if (!service || busy) return;
        setBusy(true); setFailure('');
        void service.deleteCeremony(c).then(() => reload()).catch((e) => setFailure(weddingError(e))).finally(() => setBusy(false));
      } },
    ]);
  }
  function share(c: Ceremony) {
    Alert.alert('Share with every wedding member?', 'The ceremony name, dates, times and venue will become visible in the shared wedding overview. This shares the existing event, preserving one date and record.', [
      { text: 'Keep private', style: 'cancel' }, { text: 'Share ceremony', onPress: () => {
        if (!service || busy) return;
        setBusy(true); setFailure('');
        void service.shareCeremony(c).then(() => reload()).catch((e) => setFailure(weddingError(e))).finally(() => setBusy(false));
      } },
    ]);
  }
  function makePrivate(c: Ceremony, workspace: string, label: string) {
    Alert.alert(`Move to ${label}?`, 'This removes the ceremony from the shared overview. Only this family will retain access. The change is recorded in history.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Make family-only', onPress: () => {
        if (!service || busy) return;
        setBusy(true); setFailure('');
        void service.unshareCeremony(c, workspace).then(() => reload()).catch((e) => setFailure(weddingError(e))).finally(() => setBusy(false));
      } },
    ]);
  }
  const editable = spaces.some((s) => s.can_edit);
  return <Screen wide><Heading compact title="Timeline" subtitle="Your ceremonies first, then every task deadline in date order." />
    {failure ? <Notice error>{failure}</Notice> : null}
    {loading ? <Notice>Loading ceremonies…</Notice> : error ? <Notice error>{error}</Notice> : !wedding ? <Notice>Create or join a wedding in Home first.</Notice> : <>
      <Section title="Ceremonies" detail={ceremonies.length ? `${ceremonies.length} added` : undefined} />
      {editing ? <CeremonyForm ceremony={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} /> : <>
        {!ceremonies.length ? <Card><Body>Add each function you are having, like mehendi, haldi, sangeet, the wedding and the reception. Nothing is added for you automatically, so your traditions stay yours.</Body></Card> : null}
        <View style={{ gap: 10 }}>{ceremonies.map((c) => { const space = spaces.find((s) => s.id === c.workspace_id); const shared = space?.kind === 'shared';
          const canMove = shared && (c.created_by === session?.user.id || wedding.creator_id === session?.user.id);
          return <Card key={c.id} style={{ gap: 10, padding: 16 }}>
            <View style={ds.sectionRow}><Text style={tl.title}>{c.title}</Text><Badge tone={shared ? 'sage' : 'warm'} icon={shared ? 'people-outline' : 'lock-closed-outline'}>{shared ? 'Everyone' : `${space?.name ?? 'Family'} only`}</Badge></View>
            <Text style={ds.meta}>{indianDate(c.start_date)}{c.end_date !== c.start_date ? ` – ${indianDate(c.end_date)}` : ''} · {c.all_day ? 'All day' : `${indiaTime(c.starts_at)} – ${indiaTime(c.ends_at)} IST`}{c.venue ? ` · ${c.venue}` : ''}</Text>
            {space?.can_edit || canMove || (!shared && space?.can_manage) ? <View style={ds.row}>
              {space?.can_edit ? <Chip icon="create-outline" title="Edit" accessibilityLabel={`Edit ${c.title}`} disabled={busy} onPress={() => setEditing(c)} /> : null}
              {canMove ? spaces.filter((s) => s.kind === 'family' && s.can_manage).map((s) => <Chip key={s.id} icon="lock-closed-outline" title={`Make ${s.name} only`} accessibilityLabel={`Move ${c.title} to ${s.name}`} disabled={busy} onPress={() => makePrivate(c, s.id, s.name)} />) : null}
              {!shared && space?.can_manage ? <Chip icon="people-outline" title="Share with everyone" accessibilityLabel={`Share ${c.title} with wedding`} disabled={busy} onPress={() => share(c)} /> : null}
              {space?.can_edit ? <Chip icon="trash-outline" title="Delete" accessibilityLabel={`Delete ${c.title}`} disabled={busy} onPress={() => remove(c)} /> : null}
            </View> : null}
          </Card>; })}</View>
        {editable ? <Button title="Add ceremony" onPress={() => setEditing('new')} /> : <Notice>You have view-only access.</Notice>}
      </>}
    </>}
    {wedding ? <TimelineTasks key={wedding.id} /> : null}
  </Screen>;
}
const tl = StyleSheet.create({ title: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, color: colors.text, flexShrink: 1 } });
