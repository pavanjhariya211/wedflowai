import { Alert } from '../../src/lib/confirmation';
import { useCallback, useRef, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, Chip, Section, ds } from '../../src/components/design';
import { colors, fonts } from '../../src/theme/tokens';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { Body, Button, Card, Field, Heading, Notice, Screen } from '../../src/components/ui';
import { Choice } from '../../src/wedding/Choice';
import { useWedding } from '../../src/wedding/WeddingProvider';
import { weddingError } from '../../src/wedding/validation';
import { invitationLink } from '../../src/wedding/invitation-link';
import type { Member, Role } from '../../src/wedding/models';
export default function Family() {
  const { session } = useAuth();
  const { wedding, spaces, members, invitations, service, loading, error, reload } = useWedding();
  const [workspace, setWorkspace] = useState(''), [email, setEmail] = useState(''), [role, setRole] = useState<Role>('member');
  const [showCode,setShowCode] = useState(false), [managing, setManaging] = useState('');
  const [code, setCode] = useState(''), [failure, setFailure] = useState(''), [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [now, setNow] = useState(Date.now);
  useFocusEffect(useCallback(() => { setCode(''); setNow(Date.now()); void reload(); }, [reload]));
  const allowed = spaces.filter((s) => s.can_manage || s.bootstrap);
  const selected = allowed.find((s) => s.id === workspace) ?? (allowed.length === 1 ? allowed[0] : undefined);
  const roleName = (value: Role) => value === 'member' ? 'Can edit' : value === 'viewer' ? 'View only' : 'Admin';
  async function action(operation: () => Promise<unknown>) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setFailure('');
    try { await operation(); await reload(); }
    catch (e) { setFailure(weddingError(e)); }
    finally { locked.current = false; setBusy(false); }
  }
  async function invite() {
    if (!service || !selected) { setFailure('Select a workspace.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) { setFailure('Enter the invited person’s email.'); return; }
    await action(async () => { const token = await service.invite(selected.id, email, selected.bootstrap ? 'admin' : role); setCode(token); });
  }
  function change(m: Member, nextRole: Role | null) {
    Alert.alert(nextRole ? `Change role to ${nextRole}?` : 'Remove access?', nextRole ? 'This changes what this person can do in this workspace.' : 'This removes workspace access. If they have no other membership here, they also lose wedding access.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Confirm', onPress: () => { if (service) void action(() => service.changeMember(m.workspace_id, m.user_id, nextRole)); } },
    ]);
  }
  const pending = invitations.filter((i) => !i.accepted_at && !i.revoked_at && new Date(i.expires_at).valueOf() > now);
  return <Screen><Heading compact title="Family" subtitle={wedding ? `Invite the people helping with ${wedding.title}. Everyone signs in with their own account.` : 'Plan one wedding together, each with your own account.'} />
    {failure ? <Notice error>{failure}</Notice> : null}
    {loading ? <Notice>Loading family workspaces…</Notice> : error ? <Notice error>{error}</Notice> : !wedding ? <Notice>Create or join a wedding in Home first.</Notice> : <>
      {allowed.length ? <Card><Section title="Invite someone" />
        <Field label="Their email" value={email} onChangeText={(value) => { setEmail(value); setCode(''); }} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" editable={!busy} placeholder="name@example.com" />
        {allowed.length > 1 ? <><Choice label="Where should they join?" value={selected?.id ?? ''} options={allowed.map((s) => ({ value: s.id, label: s.name }))} onChange={(id) => { setWorkspace(id); setCode(''); }} disabled={busy} />
          <Text style={ds.meta}>The shared space holds what both families see. A family space also holds that family’s private ceremonies and tasks.</Text></> : null}
        {selected?.bootstrap ? <Notice>This person will become the admin of {selected.name}. You will not see that family’s private items.</Notice> : <><Choice label="What can they do?" value={role} options={[{ value: 'member', label: 'Can edit' }, { value: 'viewer', label: 'View only' }, { value: 'admin', label: 'Admin' }]} onChange={(value) => { setRole(value); setCode(''); }} disabled={busy} />
          <Text style={ds.meta}>{role === 'member' ? 'Can add and tick off tasks and edit ceremonies.' : role === 'viewer' ? 'Can follow the plan but not change it.' : 'Can edit, and also invite or remove people.'}</Text></>}
        <Button title="Create invitation link" busy={busy} onPress={() => { void invite(); }} />
      </Card> : null}
      {code ? <Card><Body>Invitation ready for {email.trim()}. Share this link with that person. It expires in 7 days; no email or WhatsApp message has been sent automatically.</Body>
        <Text selectable accessibilityLabel="New invitation link">{invitationLink(code)}</Text>
        <Button title="Share invitation link" onPress={() => { void Share.share({ message: `Join our wedding on Wedflow. Sign in with your invited email and accept: ${invitationLink(code)}` }).catch(() => setFailure('Sharing was unavailable. Copy the link below instead.')); }} />
        {Platform.OS === 'web' ? <Button secondary title="Copy invitation link" onPress={() => { if (!navigator.clipboard) {setFailure('Select the link text and copy it manually.');return;} void navigator.clipboard.writeText(invitationLink(code)).catch(() => setFailure('Copying was unavailable. Select the link text and copy it manually.')); }} /> : null}
        <Button secondary title={showCode ? 'Hide invitation code' : 'Show invitation code instead'} onPress={() => setShowCode(!showCode)} />
        {showCode ? <Text selectable accessibilityLabel="New invitation code">{code}</Text> : null}
        <Button secondary title="Hide invitation link" onPress={() => {setCode('');setShowCode(false);}} />
      </Card> : null}
      <Section title="People" />
      {spaces.map((s) => { const people = members.filter((m) => m.workspace_id === s.id);
        return <Card key={s.id} style={{ gap: 12 }}>
        <View style={ds.sectionRow}><Text style={f.space}>{s.name}</Text><Badge tone={s.kind === 'shared' ? 'sage' : 'warm'} icon={s.kind === 'shared' ? 'people-outline' : 'lock-closed-outline'}>{s.kind === 'shared' ? 'Shared by everyone' : 'Family only'}</Badge></View>
        {s.bootstrap ? <Text style={ds.meta}>No admin yet. Invite someone from this family to look after it.</Text> : null}
        {people.map((m) => { const key = `${s.id}:${m.user_id}`; const you = m.user_id === session?.user.id;
          return <View key={m.user_id} style={{ gap: 10 }}><View style={f.person}>
          <View style={f.avatar}><Text style={f.initial}>{(m.profiles.display_name || '?')[0]!.toUpperCase()}</Text></View>
          <Text style={f.name}>{m.profiles.display_name}{you ? ' (you)' : ''}</Text><Badge>{roleName(m.role)}</Badge>
          {s.can_manage || you ? <Chip title={managing === key ? 'Done' : 'Manage'} accessibilityLabel={`${managing === key ? 'Done managing' : 'Manage'} ${m.profiles.display_name}`} onPress={() => setManaging(managing === key ? '' : key)} /> : null}
          </View>
          {managing === key ? s.can_manage ? <>
            <Choice label={`Role for ${m.profiles.display_name}`} value={m.role} disabled={busy} options={[{ value: 'admin', label: 'Admin' }, { value: 'member', label: 'Can edit' }, { value: 'viewer', label: 'View only' }]} onChange={(r) => change(m, r)} />
            <Button secondary title={`Remove ${m.profiles.display_name}`} disabled={busy} onPress={() => change(m, null)} />
          </> : <Button secondary title={`Leave ${s.name}`} disabled={busy} onPress={() => change(m, null)} /> : null}
          </View>; })}
        {!people.length && !s.bootstrap ? <Text style={ds.meta}>No one has joined yet, or members are private.</Text> : null}
      </Card>; })}
      <Section title="Waiting to join" detail={pending.length ? `${pending.length} pending` : undefined} />
      {!pending.length ? <Body>No pending invitations.</Body> : <Card style={{ gap: 12 }}>{pending.map((i) => <View key={i.id} style={f.person}>
        <Ionicons name="mail-outline" size={20} color={colors.primary} /><Text style={f.name}>{i.email}</Text><Badge tone="gold">{roleName(i.role)}</Badge>
        <Chip icon="close-outline" title="Revoke" accessibilityLabel={`Revoke invitation for ${i.email}`} disabled={busy} onPress={() => { if (service) { setCode(''); void action(() => service.revokeInvite(i.id)); } }} />
      </View>)}</Card>}
    </>}
  </Screen>;
}
const f = StyleSheet.create({
  space: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, flexShrink: 1 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.semibold, color: colors.primary, fontSize: 14 },
  name: { fontFamily: fonts.medium, fontSize: 15, color: colors.text, flex: 1, minWidth: 120 },
});
