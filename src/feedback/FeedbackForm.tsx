import { useState } from 'react';
import { View } from 'react-native';
import { Body, Button, Field, Notice } from '../components/ui';
import { Chip, Section } from '../components/design';
import { feedbackError, feedbackKinds, friendlyFeedbackError, MAX_FEEDBACK, type FeedbackDraft, type FeedbackKind } from './service';

const ratings = [1, 2, 3, 4, 5];
const ratingLabels: Record<number, string> = { 1: 'Not useful', 2: 'A little useful', 3: 'Okay', 4: 'Useful', 5: 'Very useful' };

// Pure form: the screen decides where it is sent, so this stays easy to test.
export function FeedbackForm({ onSubmit, onDone }: { onSubmit: (draft: FeedbackDraft) => Promise<unknown>; onDone: () => void }) {
 const [kind, setKind] = useState<FeedbackKind>('idea');
 const [rating, setRating] = useState<number | null>(null);
 const [message, setMessage] = useState('');
 const [contactOk, setContactOk] = useState(false);
 const [busy, setBusy] = useState(false), [error, setError] = useState(''), [failure, setFailure] = useState('');
 async function send() {
  if (busy) return;
  const draft = { kind, rating, message, contactOk };
  const problem = feedbackError(draft); setError(problem); setFailure('');
  if (problem) return;
  setBusy(true);
  try { await onSubmit(draft); onDone(); }
  catch (e) { setFailure(friendlyFeedbackError(e)); }
  finally { setBusy(false); }
 }
 return <View style={{ gap: 18 }}>
  {failure ? <Notice error>{failure}</Notice> : null}
  <View style={{ gap: 10 }}><Section title="What is this about?" />
   <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {feedbackKinds.map((k) => <Chip key={k.value} title={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />)}
   </View></View>
  <View style={{ gap: 10 }}><Section title="How useful is Wedflow so far?" detail="Optional" />
   <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {ratings.map((r) => <Chip key={r} title={String(r)} accessibilityLabel={`${r} of 5, ${ratingLabels[r]}`} selected={rating === r} onPress={() => setRating(rating === r ? null : r)} />)}
   </View>
   {rating ? <Body>{ratingLabels[rating]}</Body> : null}</View>
  <Field label="Your feedback" multiline maxLength={MAX_FEEDBACK} value={message} onChangeText={setMessage} error={error}
   placeholder={kind === 'problem' ? 'What were you trying to do, and what happened instead?' : 'What would make Wedflow more useful for your wedding?'} />
  <Chip title="You can email me about this" selected={contactOk} onPress={() => setContactOk(!contactOk)} />
  <Body>We save your message with your account, the screen you came from and the app version, so we can follow up. Please leave out phone numbers and guest details.</Body>
  <Button title="Send feedback" busy={busy} onPress={() => { void send(); }} />
 </View>;
}
