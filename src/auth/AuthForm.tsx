import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Body, Button, Card, Field, Heading, Notice, Screen } from '../components/ui';
import { Segmented } from '../components/design';
import { Pitch } from '../welcome/Pitch';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LegalLinks } from '../legal/LegalPage';
import { MINIMUM_AGE } from '../legal/details';
import { colors, fonts } from '../theme/tokens';
import { useAuth } from './AuthProvider';
import { PasswordRules } from './PasswordRules';
import { friendlyAuthError } from './errors';
import { validateAuthForm, type AuthErrors, type AuthMode } from './validation';

const titles = { 'sign-in': 'Welcome back', register: 'Start planning', 'forgot-password': 'Reset your password.' };
const subtitles = {
  'sign-in': 'Sign in to pick up where your family left off.',
  register: 'Create your account. Next, you’ll add your wedding date and get a suggested plan.',
  'forgot-password': 'We’ll email you a secure link. Open it on this device.',
};
export function AuthForm({ mode }: { mode: AuthMode }) {
  const { service } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function submit(resend = false) {
    if (inFlight.current || !service) return;
    const nextErrors = validateAuthForm(resend ? 'forgot-password' : mode, { email, password, confirmPassword, agreed });
    setErrors(nextErrors); setNotice(''); setFailure('');
    if (Object.keys(nextErrors).length) return;
    inFlight.current = true; setBusy(true);
    try {
      if (resend) {
        await service.resendVerification(email);
        setNotice('If this account needs verification, a new link is on its way. Check your inbox and spam folder.');
      } else if (mode === 'register') {
        const result = await service.register(email, password);
        if (result.signedIn) router.replace('/');
        else setNotice('Check your email for a verification link. If you already have an account, sign in instead. Open the link on this device.');
      } else if (mode === 'forgot-password') {
        await service.resetPassword(email);
        setNotice('If an account exists for this email, you’ll receive a password reset link. Check your inbox and spam folder.');
      } else {
        await service.signIn(email, password);
        router.replace('/');
      }
      setPassword(''); setConfirmPassword('');
    } catch (error) { setFailure(friendlyAuthError(error)); }
    finally { inFlight.current = false; setBusy(false); }
  }

  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const form = <>
    {failure ? <Notice error>{failure}</Notice> : null}
    {notice ? <Notice>{notice}</Notice> : null}
    <Card>
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoCorrect={false}
        keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!busy} />
      {mode !== 'forgot-password' ? <Field label="Password" value={password} onChangeText={setPassword} error={errors.password}
        secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!busy}
        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        textContentType={mode === 'register' ? 'newPassword' : 'password'} /> : null}
      {mode === 'register' ? <><PasswordRules password={password} />
        <Field label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} error={errors.confirmPassword}
          secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" editable={!busy} />
        <Consent checked={agreed} onChange={setAgreed} error={errors.agreed} disabled={busy} /></> : null}
      <Button title={mode === 'register' ? 'Create account' : mode === 'forgot-password' ? 'Send reset link' : 'Sign in'}
        onPress={() => { void submit(); }} busy={busy} disabled={!service} />
    </Card>
    {mode === 'sign-in' ? <View style={a.links}>
      <TextLink title="Forgot password?" onPress={() => router.push('/auth/forgot-password')} disabled={busy} />
      <TextLink title="Resend verification email" onPress={() => { void submit(true); }} disabled={busy || !service} />
    </View> : mode === 'register' ? <Body>Already have an account? Use the Sign in tab above.</Body>
      : <Button secondary title="Back to sign in" onPress={() => router.replace('/auth/sign-in')} disabled={busy} />}
    {mode !== 'register' ? <LegalLinks /> : null}
  </>;
  if (mode === 'forgot-password') return <Screen><Heading title={titles[mode]} subtitle={subtitles[mode]} />{form}</Screen>;
  const panel = <View style={{ gap: 18 }}>
    <Segmented label="Sign in or create an account" value={mode} onChange={(next) => { if (next !== mode && !busy) router.replace(next === 'register' ? '/auth/register' : '/auth/sign-in'); }}
      options={[{ value: 'sign-in', label: 'Sign in' }, { value: 'register', label: 'Create account' }]} />
    <View style={{ gap: 6 }}><Text accessibilityRole="header" style={a.title}>{titles[mode]}</Text><Body>{subtitles[mode]}</Body></View>
    {form}
  </View>;
  return <Screen wide>{wide ? <View style={a.split}><Pitch /><View style={a.formColumn}>{panel}</View></View> : <><Pitch compact />{panel}</>}</Screen>;
}
// Sign-up consent (DPDP Act): an unticked box the person must tick, with the documents one tap away.
function Consent({ checked, onChange, error, disabled }: { checked: boolean; onChange: (next: boolean) => void; error?: string; disabled?: boolean }) {
  const label = `I am ${MINIMUM_AGE} or older and I agree to the Terms of Use and Privacy Policy`;
  return <View style={{ gap: 6 }}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }} disabled={disabled}
      onPress={() => onChange(!checked)} style={({ pressed }) => [a.consent, pressed && { opacity: 0.7 }]}>
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={error && !checked ? colors.error : colors.primary} />
      <Text style={a.consentText}>{label}.</Text>
    </Pressable>
    <View style={{ paddingLeft: 34 }}><LegalLinks /></View>
    {error ? <Text accessibilityLiveRegion="polite" style={a.error}>{error}</Text> : null}
  </View>;
}
function TextLink({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} hitSlop={8}
    style={({ pressed }) => [a.link, (pressed || disabled) && { opacity: 0.6 }]}><Text style={a.linkText}>{title}</Text></Pressable>;
}
const a = StyleSheet.create({
  split: { flexDirection: 'row', gap: 40, alignItems: 'stretch', paddingTop: 16 },
  formColumn: { width: 420, justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, color: colors.text },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  consent: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44 },
  consentText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: colors.text },
  error: { color: colors.error, fontFamily: fonts.medium, fontSize: 13, lineHeight: 21 },
});
