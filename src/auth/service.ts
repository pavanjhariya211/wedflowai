import type { SupabaseClient } from '@supabase/supabase-js';
import { MINIMUM_AGE, PRIVACY_VERSION, TERMS_VERSION } from '../legal/details';

// Kept on the account (Supabase user metadata) as the record of what the person agreed to.
export function signUpConsent(now = new Date()) {
  return { terms_version: TERMS_VERSION, privacy_version: PRIVACY_VERSION, minimum_age: MINIMUM_AGE, age_confirmed: true, accepted_at: now.toISOString() };
}

export function createAuthService(client: SupabaseClient, redirectUrl: string) {
  return {
    async signIn(email: string, password: string) {
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    },
    async register(email: string, password: string) {
      const { data, error } = await client.auth.signUp({
        email: email.trim(), password,
        options: { emailRedirectTo: redirectUrl, data: { consent: signUpConsent() } },
      });
      if (error) throw error;
      return { signedIn: Boolean(data.session) };
    },
    async resetPassword(email: string) {
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl });
      if (error) throw error;
    },
    async resendVerification(email: string) {
      const { error } = await client.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: redirectUrl } });
      if (error) throw error;
    },
    async updatePassword(password: string) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      // A password reset often follows a suspected compromise: end every other session.
      // The new password is already saved, so a failure here must not report the change as failed.
      await client.auth.signOut({ scope: 'others' }).catch(() => undefined);
    },
    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
  };
}
