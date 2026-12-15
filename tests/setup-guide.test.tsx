import { fireEvent, render, screen } from '@testing-library/react-native';
import { SetupGuide, setupSteps } from '../src/planning/SetupGuide';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (p: unknown) => mockPush(p) } }));

test('first-run guide points at the next missing step and sends you there', async () => {
 const steps = setupSteps({ tasks: 0, ceremonies: 0, people: 0, canInvite: true });
 await render(<SetupGuide steps={steps} weddingId="w1" />);
 expect(screen.getByText('1 of 4 done')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button', { name: 'Start: Get your suggested plan' }));
 expect(mockPush).toHaveBeenCalledWith({ pathname: '/tasks', params: { plan: 'generate' } });
 expect(screen.queryByRole('button', { name: 'Hide getting started' })).toBeNull();
});
test('guide disappears once setup is complete and skips invites for non-managers', async () => {
 expect(setupSteps({ tasks: 1, ceremonies: 1, people: 0, canInvite: false })).toHaveLength(3);
 await render(<SetupGuide steps={setupSteps({ tasks: 3, ceremonies: 2, people: 1, canInvite: true })} weddingId="w1" />);
 expect(screen.queryByText('Getting started')).toBeNull();
});
