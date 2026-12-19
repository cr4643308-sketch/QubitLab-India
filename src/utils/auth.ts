import type { CodeRunnerSettings } from '../types/store';
import { sanitizeIdentifier } from './sanitize';

// Legacy plaintext storage keys — scrubbed automatically on startup
const LEGACY_USERS_KEY = 'qubitlab_users_v1';
const LEGACY_SESSION_KEY = 'qubitlab_active_user_v1';
const LEGACY_PURCHASES_KEY = 'qubitlab_purchased_items';

const PROGRESS_STORAGE_PREFIX = 'qubitlab_progress_v2_';
const CODE_SETTINGS_KEY = 'qubitlab_code_runner_settings_v2';
const CODE_CONTENT_KEY = 'qubitlab_code_runner_content_v2';

export const NINE_DIGIT_REGEX = /^\d{9}$/;

export interface AuthResult {
  ok: boolean;
  username?: string;
  userId?: string;
  error?: string;
}

// Keep verified Bearer token strictly in JS memory (never in localStorage/sessionStorage)
let inMemoryToken: string | null = null;
let inMemoryUsername: string | null = null;

export function scrubLegacyCredentials(): void {
  try {
    localStorage.removeItem(LEGACY_USERS_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem(LEGACY_PURCHASES_KEY);
  } catch {
    // ignore storage errors
  }
}

// Run cleanup immediately when module loads
scrubLegacyCredentials();

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function getAuthHeaders(): Record<string, string> {
  return inMemoryToken ? { Authorization: `Bearer ${inMemoryToken}` } : {};
}

export function getActiveSession(): string | null {
  return inMemoryUsername;
}

export function clearActiveSession(): void {
  inMemoryToken = null;
  inMemoryUsername = null;
}

export async function signUpUser(
  rawIdentifier: string,
  rawPassword: string
): Promise<AuthResult> {
  const identifier = sanitizeIdentifier(rawIdentifier);
  const password = rawPassword.trim();

  if (identifier.length < 3) {
    return {
      ok: false,
      error: 'Enter a valid email or username (at least 3 characters).',
    };
  }

  if (!NINE_DIGIT_REGEX.test(password)) {
    return {
      ok: false,
      error: 'Access Key must be strictly 9 numeric digits.',
    };
  }

  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: { id: string; username: string };
      error?: string;
    };

    if (!res.ok || !data.token || !data.user) {
      return { ok: false, error: data.error || 'Could not create account.' };
    }

    inMemoryToken = data.token;
    inMemoryUsername = data.user.username;
    return { ok: true, username: data.user.username, userId: data.user.id };
  } catch {
    return { ok: false, error: 'Network error while creating account.' };
  }
}

export async function loginUser(
  rawIdentifier: string,
  rawPassword: string
): Promise<AuthResult> {
  const identifier = sanitizeIdentifier(rawIdentifier);
  const password = rawPassword.trim();

  if (!identifier) {
    return { ok: false, error: 'Please enter your email or username.' };
  }

  if (!password) {
    return { ok: false, error: 'Please enter your 9-digit access key.' };
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: { id: string; username: string };
      error?: string;
    };

    if (!res.ok || !data.token || !data.user) {
      return { ok: false, error: data.error || 'Invalid credentials.' };
    }

    inMemoryToken = data.token;
    inMemoryUsername = data.user.username;
    return { ok: true, username: data.user.username, userId: data.user.id };
  } catch {
    return { ok: false, error: 'Network error while signing in.' };
  }
}

export async function logoutUser(): Promise<void> {
  const token = inMemoryToken;
  clearActiveSession();
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // ignore network failure on sign-out
  }
}

export function getSavedProgress(username: string): Record<string, boolean> {
  try {
    const safeKey = username.toLowerCase().replace(/[^a-z0-9._-]/g, '_');
    const raw = localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}${safeKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProgress(
  username: string,
  progress: Record<string, boolean>
): void {
  try {
    const safeKey = username.toLowerCase().replace(/[^a-z0-9._-]/g, '_');
    localStorage.setItem(
      `${PROGRESS_STORAGE_PREFIX}${safeKey}`,
      JSON.stringify(progress)
    );
  } catch {
    // ignore storage errors
  }
}

export const DEFAULT_CODE_SETTINGS: CodeRunnerSettings = {
  accent: 'green',
  fontSize: 13,
  layout: 'horizontal',
};

export function loadCodeSettings(): CodeRunnerSettings {
  try {
    const raw = localStorage.getItem(CODE_SETTINGS_KEY);
    if (!raw) return DEFAULT_CODE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CodeRunnerSettings>;
    const fontSize =
      typeof parsed.fontSize === 'number' && [12, 13, 15, 17].includes(parsed.fontSize)
        ? parsed.fontSize
        : DEFAULT_CODE_SETTINGS.fontSize;
    const layout =
      parsed.layout === 'horizontal' || parsed.layout === 'vertical'
        ? parsed.layout
        : DEFAULT_CODE_SETTINGS.layout;
    return { ...DEFAULT_CODE_SETTINGS, fontSize, layout };
  } catch {
    return DEFAULT_CODE_SETTINGS;
  }
}

export function saveCodeSettings(settings: CodeRunnerSettings): void {
  try {
    localStorage.setItem(CODE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export interface SavedCodeContent {
  html: string;
  css: string;
  js: string;
  python: string;
}

const MAX_CODE_LEN = 25000;

export function loadCodeContent(fallback: SavedCodeContent): SavedCodeContent {
  try {
    const raw = localStorage.getItem(CODE_CONTENT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedCodeContent>;
    return {
      html: typeof parsed.html === 'string' ? parsed.html.slice(0, MAX_CODE_LEN) : fallback.html,
      css: typeof parsed.css === 'string' ? parsed.css.slice(0, MAX_CODE_LEN) : fallback.css,
      js: typeof parsed.js === 'string' ? parsed.js.slice(0, MAX_CODE_LEN) : fallback.js,
      python: typeof parsed.python === 'string' ? parsed.python.slice(0, MAX_CODE_LEN) : fallback.python,
    };
  } catch {
    return fallback;
  }
}

export function saveCodeContent(content: SavedCodeContent): void {
  try {
    localStorage.setItem(
      CODE_CONTENT_KEY,
      JSON.stringify({
        html: content.html.slice(0, MAX_CODE_LEN),
        css: content.css.slice(0, MAX_CODE_LEN),
        js: content.js.slice(0, MAX_CODE_LEN),
        python: content.python.slice(0, MAX_CODE_LEN),
      })
    );
  } catch {
    // ignore storage errors
  }
}
