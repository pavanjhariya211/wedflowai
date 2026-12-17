import { fireEvent, render, screen } from '@testing-library/react-native';
import Demo from '../app/demo';
import { AuthForm } from '../src/auth/AuthForm';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: (p: string) => mockReplace(p) } }));
jest.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: null, service: {} }) }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('../src/components/motion', () => ({ useReducedMotion: () => true }));
beforeEach(() => mockReplace.mockReset());

test('sign-in explains what Wedflow is and links to the sample', async () => {
 await render(<AuthForm mode="sign-in" />);
 expect(screen.getByText('Plan your wedding together, without the chaos.')).toBeTruthy();
 expect(screen.getByRole('link', { name: 'See a sample wedding' })).toBeTruthy();
 await fireEvent.press(screen.getByRole('tab', { name: 'Create account' }));
 expect(mockReplace).toHaveBeenCalledWith('/auth/register');
});
test('the sample wedding is clearly labelled and ticks stay local', async () => {
 await render(<Demo />);
 expect(screen.getByText(/Nothing here is real or saved/)).toBeTruthy();
 expect(screen.getByText('14 of 38 tasks done')).toBeTruthy();
 await fireEvent.press(screen.getByRole('checkbox', { name: 'Complete Book the mehendi artist (sample)' }));
 expect(screen.getByText('15 of 38 tasks done')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button', { name: 'Start planning my wedding' }));
 expect(mockReplace).toHaveBeenCalledWith('/auth/register');
});
