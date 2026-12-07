const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PasswordChecks {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Name is required.';
  }
  if (trimmed.length < 3) {
    return 'Name must be at least 3 characters long.';
  }
  if (trimmed.length > 100) {
    return 'Name must not exceed 100 characters.';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email is required.';
  }
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function getPasswordChecks(password: string): PasswordChecks {
  return {
    minLength: password.length >= 8,
    hasLetter: /[A-Za-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9\s]/.test(password),
  };
}

export function validateSignupPassword(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }

  const checks = getPasswordChecks(password);
  const missing: string[] = [];

  if (!checks.minLength) {
    missing.push('at least 8 characters');
  }
  if (!checks.hasLetter) {
    missing.push('one letter');
  }
  if (!checks.hasNumber) {
    missing.push('one number');
  }
  if (!checks.hasSpecial) {
    missing.push('one special character');
  }

  if (missing.length > 0) {
    return `Password must include ${missing.join(', ')}.`;
  }

  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }

  return null;
}

export function validateSigninPassword(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }
  return null;
}
