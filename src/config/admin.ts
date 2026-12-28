// Authorized Administrator Whitelist & RBAC Configuration

export const ADMIN_EMAILS: string[] = [
  'sannailapranav3@gmail.com'
];

/**
 * Primary Authorized Super Admin Email
 */
export const ADMIN_EMAIL = 'sannailapranav3@gmail.com';
export const SUPER_ADMIN_EMAIL = 'sannailapranav3@gmail.com';

/**
 * Allowed administrator emails whitelist
 */
export const AUTHORIZED_ADMIN_EMAILS: string[] = ADMIN_EMAILS;

/**
 * Checks if a user is an authorized administrator
 */
export function isAuthorizedAdmin(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return ADMIN_EMAILS.some(e => e.toLowerCase() === clean);
}

export function isSuperAdmin(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}

