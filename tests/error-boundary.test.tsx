import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ErrorBoundary } from '../app/_layout';
jest.mock('expo-router', () => ({ router: { replace: jest.fn() }, Stack: Object.assign(() => null, { Screen: () => null, Protected: () => null }) }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../src/lib/supabase', () => ({ supabase: null }));

test('a crashed screen offers retry and home without showing the raw error', async () => {
 const retry = jest.fn().mockResolvedValue(undefined);
 await render(<ErrorBoundary error={new Error('secret internal detail')} retry={retry} />);
 expect(screen.getByText('Something went wrong on this screen.')).toBeTruthy();
 expect(screen.queryByText(/secret internal detail/)).toBeNull();
 await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
 expect(retry).toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button', { name: 'Go to home' }));
 expect(router.replace).toHaveBeenCalledWith('/');
});
