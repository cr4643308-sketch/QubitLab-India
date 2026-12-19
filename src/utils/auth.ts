import type { CodeRunnerSettings, UpiOrder, UserProfile } from '../types/store';

// Non-sensitive profile snapshot for instant zero-flicker UI hydration.
// Actual auth credential lives strictly inside the HttpOnly cookie set by the server.
const USER_SESSION_KEY = 'qubitlab_user_session';
const PURCHASED_ITEMS_KEY = 'qubitlab_purchased_items';

// Legacy insecure keys — removed cleanly on startup
const LEGACY_USERS_KEY = 'qubitlab_users_v1';
const LEGACY_SESSION_KEY = 'qubitlab_active_user_v1';

const PROGRESS_STORAGE_PREFIX = 'qubitlab_progress_v2_';
const CODE_SETTINGS_KEY = 'qubitlab_code_runner_settings_v2';
const CODE_CONTENT_KEY = 'qubitlab_code_runner_content_v2';

export const COMMON_API_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'QubitLab',
};

export function getAuthHeaders(): Record<string, string> {
  return { 'X-Requested-With': 'QubitLab' };
}

export function scrubLegacyCredentials(): void {
  try {
    localStorage.removeItem(LEGACY_USERS_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

scrubLegacyCredentials();

export function loadCachedUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.username !== 'string') {
      return null;
    }
    return {
      id: parsed.id,
      username: parsed.username,
      webShownName: typeof parsed.webShownName === 'string' && parsed.webShownName.trim()
        ? parsed.webShownName
        : parsed.username,
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
      phone: typeof parsed.phone === 'string' ? parsed.phone : undefined,
      role: 'student',
      purchasedItems: Array.isArray(parsed.purchasedItems)
        ? parsed.purchasedItems.filter((x): x is string => typeof x === 'string')
        : [],
      hasPassword: typeof parsed.hasPassword === 'boolean' ? parsed.hasPassword : undefined,
      authProvider:
        parsed.authProvider === 'otp' ||
        parsed.authProvider === 'password' ||
        parsed.authProvider === 'google'
          ? parsed.authProvider
          : undefined,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : undefined,
    };
  } catch {
    return null;
  }
}

export function saveCachedUserProfile(user: UserProfile | null): void {
  try {
    if (!user) {
      localStorage.removeItem(USER_SESSION_KEY);
      return;
    }
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function getCachedPurchasedItems(userId?: string): string[] {
  try {
    const raw = localStorage.getItem(PURCHASED_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    // Support both legacy array format and per-user object map
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
    if (parsed && typeof parsed === 'object' && userId) {
      const list = (parsed as Record<string, unknown>)[userId];
      return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
    }
    return [];
  } catch {
    return [];
  }
}

export function saveCachedPurchasedItems(userId: string, productIds: string[]): void {
  try {
    const unique = Array.from(new Set(productIds));
    const raw = localStorage.getItem(PURCHASED_ITEMS_KEY);
    let map: Record<string, string[]> = {};
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        map = parsed as Record<string, string[]>;
      }
    }
    map[userId] = unique;
    localStorage.setItem(PURCHASED_ITEMS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getActiveSession(): string | null {
  return loadCachedUserProfile()?.username ?? null;
}

export interface SendOtpResponse {
  ok: boolean;
  challengeId?: string;
  channel?: 'email' | 'phone';
  maskedTarget?: string;
  expiresInSec?: number;
  deliveredVia?: 'email' | 'sms' | 'preview' | 'trial';
  previewOtp?: string;
  previewNotice?: string;
  error?: string;
}

export async function sendOtpCode(payload: {
  mode: 'login' | 'signup';
  contact: string;
  username?: string;
  webShownName?: string;
  secondaryEmail?: string;
  password?: string;
}): Promise<SendOtpResponse> {
  try {
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    let data: SendOtpResponse | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as SendOtpResponse;
      } catch {
        data = null;
      }
    }
    if (!data) {
      return {
        ok: false,
        error: `/api/auth/send-otp returned HTTP ${res.status} (non-JSON response). Check vercel.json API rewrites and ensure the backend server is running.`,
      };
    }
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || `OTP request failed (HTTP ${res.status}).`,
      };
    }
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    return {
      ok: false,
      error: msg
        ? `Network error while sending OTP: ${msg}`
        : 'Network error while sending OTP. Please check your connection.',
    };
  }
}

export interface VerifyOtpResponse {
  ok: boolean;
  isSignup?: boolean;
  needsPasswordSetup?: boolean;
  user?: UserProfile;
  purchasedIds?: string[];
  error?: string;
}

export async function verifyOtpCode(
  challengeId: string,
  otp: string
): Promise<VerifyOtpResponse> {
  try {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify({ challengeId, otp }),
    });
    const data = (await res.json().catch(() => ({}))) as VerifyOtpResponse;
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || 'Invalid or expired OTP.' };
    }
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return { ok: true, isSignup: data.isSignup, user: hydrated, purchasedIds: owned };
  } catch {
    return { ok: false, error: 'Network error while verifying OTP.' };
  }
}

export async function loginWithPassword(payload: {
  identifier: string;
  password: string;
}): Promise<VerifyOtpResponse> {
  try {
    const res = await fetch('/api/auth/login-password', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as VerifyOtpResponse;
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || 'Invalid login credentials.' };
    }
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return { ok: true, isSignup: false, user: hydrated, purchasedIds: owned };
  } catch {
    return { ok: false, error: 'Network error while logging in.' };
  }
}

// Reversible flag matching server OTP_SYSTEM_PAUSED default.
// Set to false (and set OTP_SYSTEM_PAUSED=false on the server) to resume 6-digit OTP.
export const OTP_VERIFICATION_PAUSED = true;

export async function directSignupWithPassword(payload: {
  contact: string;
  username: string;
  webShownName: string;
  secondaryEmail?: string;
  password: string;
}): Promise<VerifyOtpResponse> {
  try {
    const res = await fetch('/api/auth/signup-direct', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    let data: VerifyOtpResponse | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as VerifyOtpResponse;
      } catch {
        data = null;
      }
    }
    if (!data) {
      return {
        ok: false,
        error: `Could not create account (HTTP ${res.status}). Ensure the backend server is running.`,
      };
    }
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || 'Could not create account right now.' };
    }
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return { ok: true, isSignup: true, user: hydrated, purchasedIds: owned };
  } catch {
    return { ok: false, error: 'Network error while creating your account.' };
  }
}

export async function setAccountPassword(
  password: string,
  confirmPassword: string
): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  try {
    const res = await fetch('/api/auth/set-password', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify({ password, confirmPassword }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: UserProfile;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || 'Could not save password right now.' };
    }
    const existingOwned = getCachedPurchasedItems(data.user.id);
    const hydrated: UserProfile = { ...data.user, purchasedItems: existingOwned };
    saveCachedUserProfile(hydrated);
    return { ok: true, user: hydrated };
  } catch {
    return { ok: false, error: 'Network error while saving password.' };
  }
}

export interface HydratedSession {
  user: UserProfile | null;
  purchasedIds: string[];
  orders: UpiOrder[];
}

export async function hydrateSessionFromServer(): Promise<HydratedSession> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      if (res.status === 401) {
        saveCachedUserProfile(null);
      }
      return { user: null, purchasedIds: [], orders: [] };
    }
    const data = (await res.json().catch(() => ({}))) as {
      user?: UserProfile;
      purchasedIds?: string[];
      orders?: UpiOrder[];
    };
    if (!data.user) return { user: null, purchasedIds: [], orders: [] };
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return {
      user: hydrated,
      purchasedIds: owned,
      orders: Array.isArray(data.orders) ? data.orders : [],
    };
  } catch {
    const cached = loadCachedUserProfile();
    return {
      user: cached,
      purchasedIds: cached ? getCachedPurchasedItems(cached.id) : [],
      orders: [],
    };
  }
}

export async function logoutUser(): Promise<void> {
  saveCachedUserProfile(null);
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
  } catch {
    // ignore network failure on sign-out
  }
}

export function clearAllLocalQubitLabData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('qubitlab_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

export async function deleteMyAccountData(): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/account/delete-data', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not delete account data right now.' };
    }
    clearAllLocalQubitLabData();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while deleting account data.' };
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
