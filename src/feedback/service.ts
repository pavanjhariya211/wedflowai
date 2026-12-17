import type { SupabaseClient } from '@supabase/supabase-js';

export type FeedbackKind = 'idea' | 'problem' | 'praise' | 'other';
export type FeedbackDraft = { kind: FeedbackKind; rating: number | null; message: string; contactOk: boolean };
export type FeedbackContext = { screen: string; platform: string; appVersion: string };

export const feedbackKinds: { value: FeedbackKind; label: string }[] = [
 { value: 'idea', label: 'Idea or request' }, { value: 'problem', label: 'Something is wrong' },
 { value: 'praise', label: 'Something I liked' }, { value: 'other', label: 'Other' },
];
export const MAX_FEEDBACK = 2000;

export function feedbackError(draft: FeedbackDraft): string {
 const length = draft.message.trim().length;
 if (length < 3) return 'Tell us a little more, at least a few words.';
 if (length > MAX_FEEDBACK) return `Please keep it under ${MAX_FEEDBACK} characters.`;
 return '';
}

export function friendlyFeedbackError(error: unknown): string {
 const code = (error as { code?: string } | null)?.code;
 if (code === '54000') return 'You have sent a lot of feedback in a short time. Please try again a little later.';
 if (code === '42501') return 'Please sign in again to send feedback.';
 if (code === 'PGRST202') return 'Feedback is not switched on yet. Please try again later.';
 return 'Your feedback could not be sent. Check your connection and try again.';
}

export function createFeedbackService(client: SupabaseClient) {
 return {
  async submit(draft: FeedbackDraft, context: FeedbackContext): Promise<number> {
   const { data, error } = await client.rpc('wf_submit_feedback', {
    p_kind: draft.kind, p_rating: draft.rating, p_message: draft.message.trim(), p_screen: context.screen.slice(0, 60),
    p_platform: ['web', 'ios', 'android'].includes(context.platform) ? context.platform : null,
    p_app_version: context.appVersion.slice(0, 20), p_contact_ok: draft.contactOk,
   });
   if (error) throw error;
   return data as number;
  },
 };
}
