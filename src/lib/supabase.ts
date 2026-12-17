import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { authStorage, authLock } from './auth-storage';
import { environment } from '../config/environment';
import { installNativeAuthCrypto } from './native-auth-crypto';
import { fetchWithTimeout } from './request-timeout';

installNativeAuthCrypto(globalThis);

export const supabase = environment.ready ? createClient(
  environment.supabaseUrl,
  environment.supabasePublishableKey,
  {
    // Without this a hung request (for example the workspace load) never errors.
    global: { fetch: fetchWithTimeout() },
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
      lock: authLock,
    },
  },
) : null;
