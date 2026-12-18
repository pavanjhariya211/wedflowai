import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { accountError, createAccountService, exportFileName } from '../src/account/service';
import { privacy, terms } from '../src/legal/content';
import { PLACEHOLDER } from '../src/legal/details';
import { DataRights, DeleteWedding } from '../src/account/DataRights';

const mockSave = jest.fn().mockResolvedValue(undefined);
const mockRpc = jest.fn();
const mockSignOut = jest.fn().mockResolvedValue({ error: null });
const mockReplace = jest.fn();
jest.mock('../src/lib/save-file', () => ({ saveTextFile: (...args: unknown[]) => mockSave(...args) }));
jest.mock('../src/lib/supabase', () => ({ supabase: { rpc: (...args: unknown[]) => mockRpc(...args), auth: { signOut: (...args: unknown[]) => mockSignOut(...args) } } }));
jest.mock('expo-router', () => ({ router: { replace: (...args: unknown[]) => mockReplace(...args), push: jest.fn() } }));
jest.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'me', email: 'me@example.in' } } }) }));
const mockDeleteWedding = jest.fn().mockResolvedValue(undefined);
jest.mock('../src/wedding/WeddingProvider', () => ({ useWedding: () => ({
 weddings: [{ id: 'w' }], service: { deleteWedding: (...args: unknown[]) => mockDeleteWedding(...args) },
 members: [{ user_id: 'me' }, { user_id: 'aunt' }, { user_id: 'aunt' }, { user_id: 'cousin' }],
}) }));

beforeEach(() => { jest.clearAllMocks(); });

test('account service calls the data-rights RPCs and clears the local session after deletion', async () => {
 const rpc = jest.fn().mockResolvedValue({ data: { account: {} }, error: null }); const signOut = jest.fn().mockResolvedValue({ error: null });
 const service = createAccountService({ rpc, auth: { signOut } } as unknown as SupabaseClient);
 expect(await service.exportData()).toEqual({ account: {} });
 expect(rpc).toHaveBeenCalledWith('wf_export_my_data');
 await service.deleteAccount();
 expect(rpc).toHaveBeenCalledWith('wf_delete_my_account');
 expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
});
test('a failed deletion is reported and the person stays signed in', async () => {
 const rpc = jest.fn().mockResolvedValue({ data: null, error: { code: '42501' } }); const signOut = jest.fn();
 const service = createAccountService({ rpc, auth: { signOut } } as unknown as SupabaseClient);
 await expect(service.deleteAccount()).rejects.toEqual({ code: '42501' });
 expect(signOut).not.toHaveBeenCalled();
 expect(accountError({ code: '42501' })).toMatch(/sign in again/);
 expect(exportFileName(new Date('2026-12-18T05:00:00Z'))).toBe('wedflow-my-data-2026-12-18.json');
});
test('download saves the export as a JSON file', async () => {
 mockRpc.mockResolvedValueOnce({ data: { account: { email: 'me@example.in' } }, error: null });
 await render(<DataRights />);
 await fireEvent.press(screen.getByText('Download my data'));
 await waitFor(() => expect(mockSave).toHaveBeenCalled());
 expect(mockSave.mock.calls[0][0]).toMatch(/^wedflow-my-data-.*\.json$/);
 expect(JSON.parse(mockSave.mock.calls[0][1])).toEqual({ account: { email: 'me@example.in' } });
});
test('account deletion needs the typed word and then signs out', async () => {
 mockRpc.mockResolvedValue({ data: null, error: null });
 await render(<DataRights />);
 await fireEvent.press(screen.getByText('Delete my account'));
 await fireEvent.press(screen.getByText('Permanently delete my account'));
 expect(mockRpc).not.toHaveBeenCalled();
 await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'), 'delete');
 await fireEvent.press(screen.getByText('Permanently delete my account'));
 await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/auth/sign-in'));
 expect(mockRpc).toHaveBeenCalledWith('wf_delete_my_account');
});
test('wedding deletion warns how many others lose it and needs the exact name', async () => {
 const onDeleted = jest.fn();
 await render(<DeleteWedding id="w" title="Asha & Rohan" onDeleted={onDeleted} />);
 await fireEvent.press(screen.getByText('Delete this wedding'));
 expect(screen.getByText(/for you and the 2 other people in it/)).toBeTruthy();
 await fireEvent.changeText(screen.getByLabelText('Type the wedding name to confirm'), 'Asha');
 await fireEvent.press(screen.getByText('Permanently delete wedding'));
 expect(mockDeleteWedding).not.toHaveBeenCalled();
 await fireEvent.changeText(screen.getByLabelText('Type the wedding name to confirm'), 'Asha & Rohan');
 await fireEvent.press(screen.getByText('Permanently delete wedding'));
 await waitFor(() => expect(onDeleted).toHaveBeenCalled());
 expect(mockDeleteWedding).toHaveBeenCalledWith('w', 'Asha & Rohan');
});
test('legal pages cover the DPDP essentials', () => {
 const text = JSON.stringify(privacy);
 for (const phrase of ['Grievance Officer', 'Data Protection Board of India', 'Download my data', 'Nominate', 'OpenAI', 'Tokyo', '18']) expect(text).toContain(phrase);
 expect(JSON.stringify(terms)).toContain('Grievance Officer');
 // The founder's street address must never be published; email is the contact for notices.
 expect(text + JSON.stringify(terms)).not.toMatch(/Om Sai|Vihar/i);
 expect(text).toContain('airefrd@gmail.com');
 // Every founder detail is filled in: no «…» placeholder may remain on the live pages.
 expect(PLACEHOLDER.test(text)).toBe(false);
 expect(PLACEHOLDER.test(JSON.stringify(terms))).toBe(false);
});
