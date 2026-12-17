export type AuthMode = 'sign-in' | 'register' | 'forgot-password';
export type AuthFields = { email: string; password: string; confirmPassword: string; agreed?: boolean };
export type AuthErrors = Partial<Record<keyof AuthFields, string>>;

export function validateAuthForm(mode: AuthMode, fields: AuthFields): AuthErrors {
  const errors: AuthErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) || fields.email.trim().length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  if (mode === 'sign-in' && !fields.password) errors.password = 'Enter your password.';
  if (mode === 'register') Object.assign(errors, validateNewPassword(fields.password, fields.confirmPassword));
  if (mode === 'register' && !fields.agreed) errors.agreed = 'Please confirm you are 18 or older and agree to the Terms and Privacy Policy.';
  return errors;
}

// New-password policy (16 Dec 2026). Keep Supabase Auth's minimum length at or below MIN_PASSWORD_LENGTH.
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const passwordRules = [
  { key: 'length', label: `At least ${MIN_PASSWORD_LENGTH} characters`, test: (p: string) => p.length >= MIN_PASSWORD_LENGTH },
  { key: 'upper', label: 'One uppercase letter (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { key: 'number', label: 'One number (0–9)', test: (p: string) => /[0-9]/.test(p) },
  { key: 'special', label: 'One special character (like ! @ # $ %)', test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
] as const;

export function validateNewPassword(password: string, confirmation: string): AuthErrors {
  const errors: AuthErrors = {};
  const missing = passwordRules.find((rule) => !rule.test(password));
  if (missing) errors.password = `Password needs: ${missing.label.toLowerCase()}.`;
  else if (password.length > MAX_PASSWORD_LENGTH) errors.password = `Use no more than ${MAX_PASSWORD_LENGTH} characters.`;
  if (password !== confirmation) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}
