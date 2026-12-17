import { useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';
import { Body, Button, Card, Field, Notice } from '../components/ui';
import { Section } from '../components/design';
import { LegalLinks } from '../legal/LegalPage';
import { supabase } from '../lib/supabase';
import { saveTextFile } from '../lib/save-file';
import { useWedding } from '../wedding/WeddingProvider';
import { DELETE_WORD, accountError, createAccountService, exportFileName } from './service';

// Settings card for the DPDP rights the app handles itself: access (download) and erasure (delete).
export function DataRights() {
 const { session } = useAuth();
 const service = useMemo(() => supabase ? createAccountService(supabase) : null, []);
 const [stage, setStage] = useState<'idle' | 'confirm-delete'>('idle');
 const [typed, setTyped] = useState('');
 const [busy, setBusy] = useState<'' | 'export' | 'delete'>(''), [failure, setFailure] = useState(''), [notice, setNotice] = useState('');
 const locked = useRef(false);
 async function run(kind: 'export' | 'delete', work: () => Promise<void>) {
  if (!service || locked.current) return;
  locked.current = true; setBusy(kind); setFailure(''); setNotice('');
  try { await work(); } catch (error) { setFailure(accountError(error)); }
  finally { locked.current = false; setBusy(''); }
 }
 const download = () => run('export', async () => {
  const data = await service!.exportData();
  await saveTextFile(exportFileName(), JSON.stringify(data, null, 2));
  setNotice('Your data file is ready. It includes your account details and the wedding plans you can see.');
 });
 const remove = () => run('delete', async () => { await service!.deleteAccount(); router.replace('/auth/sign-in'); });
 return <Card><Section title="Privacy and your data" />
  <Body>Download a copy of everything Wedflow holds about you, or delete your account. Read how we handle your data in the Privacy Policy.</Body>
  {failure ? <Notice error>{failure}</Notice> : null}
  {notice ? <Notice>{notice}</Notice> : null}
  <Button secondary title="Download my data" busy={busy === 'export'} disabled={!!busy || !service} onPress={() => { void download(); }} />
  {stage === 'idle' ? <Button secondary title="Delete my account" disabled={!!busy || !service} onPress={() => { setStage('confirm-delete'); setTyped(''); }} />
   : <DeleteAccount email={session?.user.email} typed={typed} setTyped={setTyped} busy={busy === 'delete'}
     onCancel={() => setStage('idle')} onConfirm={() => { void remove(); }} />}
  <LegalLinks />
 </Card>;
}

function DeleteAccount({ email, typed, setTyped, busy, onCancel, onConfirm }: { email?: string; typed: string; setTyped: (v: string) => void; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
 const { weddings } = useWedding();
 const ready = typed.trim().toUpperCase() === DELETE_WORD;
 const shared = weddings.length ? ' Weddings only you use are deleted completely. In weddings your family still uses, the plan stays for them: your shared tasks move to another family member, and admin duties pass to someone still there.' : '';
 return <Card>
  <Notice error>{`Deleting ${email ?? 'your account'} cannot be undone. We delete your sign-in, name, personal tasks, feedback and invitations sent to you straight away.${shared} Download your data first if you want a copy.`}</Notice>
  <Field label={`Type ${DELETE_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} editable={!busy} />
  <Button title="Permanently delete my account" busy={busy} disabled={!ready} onPress={onConfirm} />
  <Button secondary title="Keep my account" disabled={busy} onPress={onCancel} />
 </Card>;
}

// Shown to wedding admins in Settings. Deleting removes the wedding for everyone in it.
export function DeleteWedding({ id, title, onDeleted }: { id: string; title: string; onDeleted: () => void }) {
 const { session } = useAuth(); const { service, members } = useWedding();
 const [open, setOpen] = useState(false), [typed, setTyped] = useState(''), [busy, setBusy] = useState(false), [failure, setFailure] = useState('');
 const others = new Set(members.filter((m) => m.user_id !== session?.user.id).map((m) => m.user_id)).size;
 async function remove() {
  if (!service || busy) return; setBusy(true); setFailure('');
  try { await service.deleteWedding(id, typed); setOpen(false); onDeleted(); }
  catch (error) { setFailure(accountError(error)); }
  finally { setBusy(false); }
 }
 if (!open) return <Button secondary title="Delete this wedding" onPress={() => { setOpen(true); setTyped(''); setFailure(''); }} />;
 return <Card>
  <Notice error>{`This permanently deletes "${title}" with all its ceremonies, tasks, family spaces and invitations${others ? `, for you and the ${others} other ${others === 1 ? 'person' : 'people'} in it` : ''}. It cannot be undone.`}</Notice>
  {failure ? <Notice error>{failure}</Notice> : null}
  <Field label="Type the wedding name to confirm" placeholder={title} value={typed} onChangeText={setTyped} autoCorrect={false} editable={!busy} />
  <Button title="Permanently delete wedding" busy={busy} disabled={typed.trim() !== title} onPress={() => { void remove(); }} />
  <Button secondary title="Keep this wedding" disabled={busy} onPress={() => setOpen(false)} />
 </Card>;
}
