import { useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { friendlyAuthError } from '../../src/auth/errors';
import { Body, Button, Card, Heading, Notice, Screen } from '../../src/components/ui';
import { Section } from '../../src/components/design';
import { useWedding } from '../../src/wedding/WeddingProvider';
import { WeddingForm } from '../../src/wedding/WeddingForm';
import { JoinForm } from '../../src/wedding/JoinForm';
import { Choice } from '../../src/wedding/Choice';
import { indianDate } from '../../src/wedding/validation';
import { DataRights, DeleteWedding } from '../../src/account/DataRights';

// Everything that is not day-to-day planning lives here, so Home can stay focused.
export default function Settings() {
  const { session, service: auth } = useAuth();
  const { wedding, weddings, ceremonies, reload } = useWedding();
  const [mode, setMode] = useState<'view' | 'create' | 'edit' | 'join'>('view');
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState('');
  async function signOut() {
    if (!auth || busy) return;
    setBusy(true); setFailure('');
    try { await auth.signOut(); } catch (error) { setFailure(friendlyAuthError(error)); }
    finally { setBusy(false); }
  }
  if (mode === 'create' || mode === 'edit') return <Screen><Heading compact title={mode === 'edit' ? 'Edit wedding details' : 'Create another wedding'} />
    <WeddingForm wedding={mode === 'edit' ? wedding ?? undefined : undefined} onDone={() => { const created = mode === 'create'; setMode('view'); if (created) router.push({ pathname: '/tasks', params: { plan: 'generate' } }); }} onCancel={() => setMode('view')} /></Screen>;
  if (mode === 'join') return <Screen><Heading compact title="Join a wedding" subtitle="Paste the invitation code a family member shared with you." />
    <JoinForm onDone={() => setMode('view')} /><Button secondary title="Back" onPress={() => setMode('view')} /></Screen>;
  const money = wedding?.budget_paise != null ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(wedding.budget_paise / 100) : null;
  return <Screen><Heading compact title="Settings" subtitle="Your wedding details, other weddings and your account." />
    {failure ? <Notice error>{failure}</Notice> : null}
    {wedding ? <Card><Section title="This wedding" />
      <Body>{wedding.title}</Body>
      <Body>{indianDate(wedding.main_date)} · {wedding.city ?? 'City not set'}{money ? ` · Budget ${money}` : ''}</Body>
      <Body>{wedding.format === 'single' ? 'One wedding day' : 'Several days of functions'} · {wedding.sharing_mode === 'shared' ? 'Both families share one workspace' : 'Each family has its own space, plus a shared overview'} · {ceremonies.length} {ceremonies.length === 1 ? 'ceremony' : 'ceremonies'}</Body>
      {wedding.creator_id === session?.user.id ? <><Button secondary title="Edit wedding details" onPress={() => setMode('edit')} />
        <DeleteWedding key={wedding.id} id={wedding.id} title={wedding.title} onDeleted={() => { void reload(); }} /></>
        : <Body>Only the person who runs this wedding can edit or delete its details.</Body>}
    </Card> : null}
    <Card><Section title="Your weddings" />
      {weddings.length > 1 && wedding ? <Choice label="Currently showing" value={wedding.id} options={weddings.map((w) => ({ value: w.id, label: w.title }))} onChange={(id) => { void reload(id); }} /> : null}
      <Button secondary title={wedding ? 'Create another wedding' : 'Create your wedding'} onPress={() => setMode('create')} />
      <Button secondary title="Join with an invitation code" onPress={() => setMode('join')} />
    </Card>
    <Card><Section title="Account" />
      <Body>Signed in as {session?.user.email ?? 'your account'}</Body>
      <Button secondary title="Sign out of this device" busy={busy} onPress={() => { void signOut(); }} />
    </Card>
    <DataRights />
    <Card><Section title="Help us improve Wedflow" />
      <Body>Found something confusing, or wish Wedflow did something it does not? Tell us. It takes a minute.</Body>
      <Button title="Send feedback" onPress={() => router.push({ pathname: '/feedback', params: { from: '/settings' } })} />
    </Card>
    <Card><Section title="About Wedflow" />
      <Body>Wedflow helps your families plan one wedding together: a suggested task plan, every ceremony on one timeline, and shared or private family spaces.</Body>
      <Body>Coming later: budget tracking, reminders, and automatic rescheduling.</Body>
      <Button secondary title="See the sample wedding" onPress={() => router.push('/demo')} />
    </Card>
  </Screen>;
}
