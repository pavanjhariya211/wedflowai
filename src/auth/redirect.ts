import { Platform } from 'react-native';
import * as Linking from 'expo-linking';

// The live website. Android opens links on this host in the app (verified App Links,
// see public/.well-known/assetlinks.json and android.intentFilters in app.json).
export const SITE_ORIGIN = 'https://wedflowai.netlify.app';

// Where Supabase sends email links (sign-up confirmation, password reset).
// On Android this is an https App Link, so the link opens the installed app, which holds the
// PKCE verifier. The website URL is already an allowed redirect in Supabase Auth, so no
// dashboard change is needed. On the web it is the current site.
export function authRedirectUrl(os: string = Platform.OS): string {
  if (os === 'web') return Linking.createURL('auth/callback');
  return `${SITE_ORIGIN}/auth/callback`;
}

// When an email link opens in a phone browser instead of the app, the browser cannot finish
// the sign-in (the app holds the secret half). This builds a link that hands the same
// one-time code to the installed app.
export function appHandoffUrl(url: string): string | null {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  const code = parsed.searchParams.get('code');
  if (!code || code.length > 4096) return null;
  const params = new URLSearchParams({ code });
  const flowId = parsed.searchParams.get('sb_flow_id');
  if (flowId && /^[a-zA-Z0-9_-]{8,64}$/.test(flowId)) params.set('sb_flow_id', flowId);
  return `wedflow://auth/callback?${params.toString()}`;
}

export function isAndroidBrowser(userAgent: string | undefined = globalThis.navigator?.userAgent): boolean {
  return Platform.OS === 'web' && typeof userAgent === 'string' && /Android/i.test(userAgent);
}
