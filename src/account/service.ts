import type { SupabaseClient } from '@supabase/supabase-js';

// Data rights (DPDP Act): a copy of the person's data, and deleting their account.
export function createAccountService(client: SupabaseClient) {
 return {
  async exportData(): Promise<unknown> {
   const { data, error } = await client.rpc('wf_export_my_data');
   if (error) throw error;
   return data as unknown;
  },
  async deleteAccount() {
   const { error } = await client.rpc('wf_delete_my_account');
   if (error) throw error;
   // The account no longer exists on the server; clear the saved session on this device.
   await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  },
 };
}

export function exportFileName(now = new Date()) {
 return `wedflow-my-data-${now.toISOString().slice(0, 10)}.json`;
}

export const DELETE_WORD = 'DELETE';
export function accountError(error: unknown): string {
 const value = error as { code?: string; name?: string } | null;
 if (value?.code === '42501') return 'Please sign in again, then try once more.';
 if (value?.code === '22023') return 'Type the wedding name exactly as shown to delete it.';
 if (value?.name === 'TypeError' || value?.name === 'TimeoutError' || value?.code === '') return 'Could not connect. Check your network and try again.';
 return 'That did not work. Check your connection and try again. If it keeps failing, write to us.';
}
