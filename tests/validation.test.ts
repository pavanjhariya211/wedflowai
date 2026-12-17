import { validateAuthForm, validateNewPassword } from '../src/auth/validation';

describe('authentication input validation', () => {
  test('requires an email and password before sign in', () => {
    expect(validateAuthForm('sign-in', { email: 'bad', password: '', confirmPassword: '' })).toEqual({
      email: 'Enter a valid email address.', password: 'Enter your password.',
    });
  });
  test('does not apply new-password policy to an existing account', () => {
    expect(validateAuthForm('sign-in', { email: ' user@example.in ', password: 'old', confirmPassword: '' })).toEqual({});
  });
  test('registration rejects short and mismatched passwords', () => {
    expect(validateAuthForm('register', { email: 'user@example.in', password: 'short', confirmPassword: 'different', agreed: true }))
      .toEqual({ password: 'Password needs: at least 8 characters.', confirmPassword: 'Passwords do not match.' });
  });
  test('registration needs age and terms consent', () => {
    expect(validateAuthForm('register', { email: 'user@example.in', password: 'Shaadi1!', confirmPassword: 'Shaadi1!' }))
      .toEqual({ agreed: expect.stringMatching(/18 or older/) });
    expect(validateAuthForm('register', { email: 'user@example.in', password: 'Shaadi1!', confirmPassword: 'Shaadi1!', agreed: true })).toEqual({});
  });
  test('reset email does not require a password', () => {
    expect(validateAuthForm('forgot-password', { email: 'user@example.in', password: '', confirmPassword: '' })).toEqual({});
  });
  test('accepts 8 characters with an uppercase letter, a number and a special character', () => {
    expect(validateNewPassword('Shaadi1!', 'Shaadi1!')).toEqual({});
  });
  test('names the first missing requirement', () => {
    expect(validateNewPassword('shaadi1!', 'shaadi1!').password).toMatch(/uppercase/);
    expect(validateNewPassword('Shaadi!!', 'Shaadi!!').password).toMatch(/number/);
    expect(validateNewPassword('Shaadi12', 'Shaadi12').password).toMatch(/special/);
    expect(validateNewPassword('Shaad1 x', 'Shaad1 x').password).toMatch(/special/);
  });
  test('does not trim password whitespace', () => {
    expect(validateNewPassword('A memorable phrase 1! ', 'A memorable phrase 1!')).toHaveProperty('confirmPassword');
  });
  test('caps new passwords before sending a request', () => {
    expect(validateNewPassword('Aa1!' + 'x'.repeat(125), 'Aa1!' + 'x'.repeat(125))).toHaveProperty('password');
  });
});
