import { describe, expect, it } from 'vitest';
import {
  getPasswordChecks,
  validateEmail,
  validateName,
  validateSignupPassword,
} from './validation';

describe('validation helpers', () => {
  it('validates trimmed name length >= 3', () => {
    expect(validateName('')).toBe('Name is required.');
    expect(validateName('  ab  ')).toBe(
      'Name must be at least 3 characters long.',
    );
    expect(validateName('  Jane Doe  ')).toBeNull();
  });

  it('validates email format', () => {
    expect(validateEmail('')).toBe('Email is required.');
    expect(validateEmail('not-an-email')).toBe(
      'Please enter a valid email address.',
    );
    expect(validateEmail('  jane@example.com ')).toBeNull();
  });

  it('checks all signup password complexity rules', () => {
    expect(getPasswordChecks('StrongP@ss1')).toEqual({
      minLength: true,
      hasLetter: true,
      hasNumber: true,
      hasSpecial: true,
    });

    expect(validateSignupPassword('short1!')).toContain('at least 8 characters');
    expect(validateSignupPassword('Password123')).toContain(
      'one special character',
    );
    expect(validateSignupPassword('Password!@#')).toContain('one number');
    expect(validateSignupPassword('12345678!@#')).toContain('one letter');
    expect(validateSignupPassword('Password 1')).toContain(
      'one special character',
    );
    expect(validateSignupPassword('StrongP@ss1')).toBeNull();
  });
});
