/**
 * Lightweight input sanitization & safe validation helpers for QubitLab.
 */

// Removes ASCII control characters (except optional newline/tab) to prevent injection quirks.
export function stripControlChars(value: string, allowNewlines = false): string {
  if (allowNewlines) {
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  }
  return value.replace(/[\u0000-\u001F\u007F]/g, '');
}

export function sanitizeTextInput(
  value: string,
  maxLength: number,
  allowNewlines = false
): string {
  return stripControlChars(value, allowNewlines).trim().slice(0, maxLength);
}

export function sanitizeIdentifier(value: string): string {
  // Allow email/username safe characters only
  return stripControlChars(value, false)
    .replace(/[<>'"`;\\]/g, '')
    .trim()
    .slice(0, 80);
}

export function sanitizeReferralCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
}

export function escapeInlineClosingTag(code: string, tagName: string): string {
  const re = new RegExp(`</(${tagName})`, 'gi');
  return code.replace(re, '<\\/$1');
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
