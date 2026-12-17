import type { SupabaseClient } from '@supabase/supabase-js';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FeedbackForm } from '../src/feedback/FeedbackForm';
import { createFeedbackService, friendlyFeedbackError } from '../src/feedback/service';

test('service trims the message and sends only the minimal context', async () => {
 const rpc = jest.fn().mockResolvedValue({ data: 7, error: null });
 const service = createFeedbackService({ rpc } as unknown as SupabaseClient);
 expect(await service.submit({ kind: 'problem', rating: 2, message: '  Timeline is empty  ', contactOk: true }, { screen: '/timeline', platform: 'web', appVersion: '0.1.0' })).toBe(7);
 expect(rpc).toHaveBeenCalledWith('wf_submit_feedback', { p_kind: 'problem', p_rating: 2, p_message: 'Timeline is empty', p_screen: '/timeline', p_platform: 'web', p_app_version: '0.1.0', p_contact_ok: true });
});
test('unknown platforms are not sent and database errors surface', async () => {
 const rpc = jest.fn().mockResolvedValue({ data: null, error: { code: '54000' } });
 const service = createFeedbackService({ rpc } as unknown as SupabaseClient);
 await expect(service.submit({ kind: 'idea', rating: null, message: 'More themes', contactOk: false }, { screen: '', platform: 'macos', appVersion: '' })).rejects.toEqual({ code: '54000' });
 expect(rpc.mock.calls[0][1]).toEqual(expect.objectContaining({ p_platform: null }));
 expect(friendlyFeedbackError({ code: '54000' })).toMatch(/a lot of feedback/);
 expect(friendlyFeedbackError({ code: 'PGRST202' })).toMatch(/not switched on/);
});
test('form blocks empty feedback, then sends the chosen category, rating and consent', async () => {
 const onSubmit = jest.fn().mockResolvedValue(1), onDone = jest.fn();
 await render(<FeedbackForm onSubmit={onSubmit} onDone={onDone} />);
 await fireEvent.press(screen.getByRole('button', { name: 'Send feedback' }));
 expect(screen.getByText('Tell us a little more, at least a few words.')).toBeTruthy();
 expect(onSubmit).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByLabelText('Something is wrong'));
 await fireEvent.press(screen.getByLabelText('4 of 5, Useful'));
 await fireEvent.press(screen.getByLabelText('You can email me about this'));
 await fireEvent.changeText(screen.getByLabelText('Your feedback'), 'Invite link did not open on my phone');
 await fireEvent.press(screen.getByRole('button', { name: 'Send feedback' }));
 expect(onSubmit).toHaveBeenCalledWith({ kind: 'problem', rating: 4, message: 'Invite link did not open on my phone', contactOk: true });
 expect(onDone).toHaveBeenCalled();
});
test('a failed send keeps the message and explains what happened', async () => {
 const onSubmit = jest.fn().mockRejectedValue({ code: 'network' }), onDone = jest.fn();
 await render(<FeedbackForm onSubmit={onSubmit} onDone={onDone} />);
 await fireEvent.changeText(screen.getByLabelText('Your feedback'), 'Love the countdown');
 await fireEvent.press(screen.getByRole('button', { name: 'Send feedback' }));
 expect(await screen.findByText(/could not be sent/)).toBeTruthy();
 expect(screen.getByDisplayValue('Love the countdown')).toBeTruthy();
 expect(onDone).not.toHaveBeenCalled();
});
