import bcrypt from 'bcryptjs';
import { env } from '../config/env.ts';

const WEAK_PASSWORDS = new Set([
  'password',
  'password123',
  'admin123',
  'admin@123',
  '12345678',
  '123456789',
  'qwerty123',
  'dailydoodh',
  'dailydoodh123',
  'changeme123',
  'welcome123',
  'letmein123',
]);

export function validatePasswordStrength(password: string): {
  valid: boolean;
  reason?: string;
} {
  if (password.length < 8) {
    return {
      valid: false,
      reason: 'Password must be at least 8 characters long.',
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      reason: 'Password must be at most 128 characters long.',
    };
  }
  if (WEAK_PASSWORDS.has(password.trim().toLowerCase())) {
    return {
      valid: false,
      reason: 'Password is too common or matches a placeholder value.',
    };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasLetter || !hasDigit) {
    return {
      valid: false,
      reason: 'Password must contain at least one letter and one number.',
    };
  }
  return { valid: true };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.bcryptSaltRounds);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
