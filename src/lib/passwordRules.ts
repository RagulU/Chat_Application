export interface PasswordRuleCheck {
  id: string;
  label: string;
  valid: boolean;
}

export function evaluatePasswordRules(
  password = '',
  confirmPassword = ''
): { checks: PasswordRuleCheck[]; allValid: boolean } {
  const checks: PasswordRuleCheck[] = [
    { id: 'len', label: 'Minimum 8 characters', valid: password.length >= 8 },
    { id: 'upper', label: 'Uppercase letter', valid: /[A-Z]/.test(password) },
    { id: 'lower', label: 'Lowercase letter', valid: /[a-z]/.test(password) },
    { id: 'num', label: 'Number (0-9)', valid: /\d/.test(password) },
    { id: 'spec', label: 'Special character', valid: /[^A-Za-z0-9\s]/.test(password) },
    {
      id: 'match',
      label: 'Passwords match',
      valid: password.length > 0 && password === confirmPassword,
    },
  ];

  return {
    checks,
    allValid: checks.every((c) => c.valid),
  };
}
