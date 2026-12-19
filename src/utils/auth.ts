import type { CodeRunnerSettings, UpiOrder, UserProfile } from '../types/store';
import {
  detectContactType,
  passwordSchema,
  usernameSchema,
  webShownNameSchema,
} from './pricing';

// Non-sensitive profile snapshot for instant zero-flicker UI hydration.
// When the Express backend is running, auth lives in its HttpOnly cookie (ql_session).
// When hosted statically without an Express API (e.g. Vercel static deploy returning 404),
// local accounts fall back cleanly using salted Web Crypto SHA-256 password hashes.
const USER_SESSION_KEY = 'qubitlab_user_session';
const PURCHASED_ITEMS_KEY = 'qubitlab_purchased_items';
const LOCAL_ACCOUNTS_KEY = 'qubitlab_local_accounts_v1';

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
        parsed.authProvider === 'password' || parsed.authProvider === 'google'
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

export interface AuthResponse {
  ok: boolean;
  isSignup?: boolean;
  needsPasswordSetup?: boolean;
  user?: UserProfile;
  purchasedIds?: string[];
  error?: string;
}

interface LocalAccountRecord {
  id: string;
  username: string;
  webShownName: string;
  email?: string;
  phone?: string;
  salt: string;
  hash: string;
  createdAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback non-crypto digest strictly if SubtleCrypto is unavailable on insecure http://
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function createRandomSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  return `${Date.now().toString(16)}_${Math.random().toString(16).slice(2)}`;
}

function createLocalUserId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ql_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: LocalAccountRecord[]): void {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage errors
  }
}

function toLocalUserProfile(rec: LocalAccountRecord): UserProfile {
  const owned = getCachedPurchasedItems(rec.id);
  return {
    id: rec.id,
    username: rec.username,
    webShownName: rec.webShownName,
    email: rec.email,
    phone: rec.phone,
    role: 'student',
    purchasedItems: owned,
    hasPassword: true,
    authProvider: 'password',
    createdAt: rec.createdAt,
  };
}

function shouldFallbackToLocal(status: number, hasJsonBody: boolean): boolean {
  return status === 404 || status === 405 || !hasJsonBody;
}

async function signupLocally(payload: {
  contact: string;
  username: string;
  webShownName: string;
  secondaryEmail?: string;
  password: string;
}): Promise<AuthResponse> {
  const detected = detectContactType(payload.contact);
  if (detected.type === 'invalid') {
    return { ok: false, error: 'Enter a valid Email address or 10-digit Indian mobile number.' };
  }
  const uCheck = usernameSchema.safeParse(payload.username);
  if (!uCheck.success) {
    return { ok: false, error: uCheck.error.issues[0]?.message || 'Invalid username.' };
  }
  const nCheck = webShownNameSchema.safeParse(payload.webShownName);
  if (!nCheck.success) {
    return { ok: false, error: nCheck.error.issues[0]?.message || 'Invalid display name.' };
  }
  const pCheck = passwordSchema.safeParse(payload.password);
  if (!pCheck.success) {
    return {
      ok: false,
      error: pCheck.error.issues[0]?.message || 'Create a password with at least 8 characters.',
    };
  }
  let cleanSecondaryEmail: string | undefined;
  if (payload.secondaryEmail) {
    const sec = detectContactType(payload.secondaryEmail);
    if (sec.type !== 'email') {
      return { ok: false, error: 'Secondary email address looks invalid.' };
    }
    cleanSecondaryEmail = sec.normalized;
  }

  const accounts = loadLocalAccounts();
  const cleanUsername = uCheck.data;
  if (accounts.some((a) => a.username === cleanUsername)) {
    return { ok: false, error: `Username @${cleanUsername} is already taken.` };
  }
  if (detected.type === 'email' && accounts.some((a) => a.email === detected.normalized)) {
    return { ok: false, error: 'This email is already registered. Please switch to Login.' };
  }
  if (detected.type === 'phone' && accounts.some((a) => a.phone === detected.normalized)) {
    return { ok: false, error: 'This mobile number is already registered. Please switch to Login.' };
  }

  const salt = createRandomSalt();
  const hash = await sha256Hex(`${salt}:${pCheck.data}`);
  const record: LocalAccountRecord = {
    id: createLocalUserId(),
    username: cleanUsername,
    webShownName: nCheck.data.trim(),
    email: detected.type === 'email' ? detected.normalized : cleanSecondaryEmail,
    phone: detected.type === 'phone' ? detected.normalized : undefined,
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  saveLocalAccounts([...accounts, record]);
  const profile = toLocalUserProfile(record);
  saveCachedUserProfile(profile);
  saveCachedPurchasedItems(profile.id, []);
  return { ok: true, isSignup: true, user: profile, purchasedIds: [] };
}

async function loginLocally(payload: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  const trimmed = payload.identifier.trim();
  const detected = detectContactType(trimmed);
  const accounts = loadLocalAccounts();
  const rec = accounts.find((a) => {
    if (detected.type === 'email') return a.email === detected.normalized;
    if (detected.type === 'phone') return a.phone === detected.normalized;
    return a.username === trimmed.toLowerCase().replace(/^@+/, '');
  });
  if (!rec) {
    return {
      ok: false,
      error: 'No matching account found. Check your details or switch to Sign Up.',
    };
  }
  const candidate = await sha256Hex(`${rec.salt}:${payload.password}`);
  if (candidate !== rec.hash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }
  const profile = toLocalUserProfile(rec);
  saveCachedUserProfile(profile);
  return {
    ok: true,
    isSignup: false,
    user: profile,
    purchasedIds: profile.purchasedItems ?? [],
  };
}

export async function loginWithPassword(payload: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth/login-password', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    let data: AuthResponse | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as AuthResponse;
      } catch {
        data = null;
      }
    }
    if (shouldFallbackToLocal(res.status, data !== null)) {
      return loginLocally(payload);
    }
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Invalid login credentials.' };
    }
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return { ok: true, isSignup: false, user: hydrated, purchasedIds: owned };
  } catch {
    return loginLocally(payload);
  }
}

export async function directSignupWithPassword(payload: {
  contact: string;
  username: string;
  webShownName: string;
  secondaryEmail?: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth/signup-direct', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    let data: AuthResponse | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as AuthResponse;
      } catch {
        data = null;
      }
    }
    if (shouldFallbackToLocal(res.status, data !== null)) {
      return signupLocally(payload);
    }
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Could not create account right now.' };
    }
    const owned = Array.isArray(data.purchasedIds) ? data.purchasedIds : [];
    const hydrated: UserProfile = { ...data.user, purchasedItems: owned };
    saveCachedUserProfile(hydrated);
    saveCachedPurchasedItems(hydrated.id, owned);
    return { ok: true, isSignup: true, user: hydrated, purchasedIds: owned };
  } catch {
    return signupLocally(payload);
  }
}

export async function setAccountPassword(
  password: string,
  confirmPassword: string
): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  if (password !== confirmPassword) {
    return { ok: false, error: 'Passwords do not match.' };
  }
  const pCheck = passwordSchema.safeParse(password);
  if (!pCheck.success) {
    return { ok: false, error: pCheck.error.issues[0]?.message || 'Invalid password.' };
  }

  const updateLocalPassword = async (): Promise<{ ok: boolean; user?: UserProfile; error?: string }> => {
    const cached = loadCachedUserProfile();
    if (!cached) {
      return { ok: false, error: 'Session expired. Please sign in again.' };
    }
    const accounts = loadLocalAccounts();
    const idx = accounts.findIndex((a) => a.id === cached.id || a.username === cached.username);
    if (idx === -1) {
      return { ok: false, error: 'Account not found locally. Please sign in again.' };
    }
    const salt = createRandomSalt();
    const hash = await sha256Hex(`${salt}:${pCheck.data}`);
    accounts[idx] = { ...accounts[idx], salt, hash };
    saveLocalAccounts(accounts);
    const updated: UserProfile = { ...cached, hasPassword: true, authProvider: 'password' };
    saveCachedUserProfile(updated);
    return { ok: true, user: updated };
  };

  try {
    const res = await fetch('/api/auth/set-password', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify({ password, confirmPassword }),
    });
    const rawText = await res.text();
    let data: { ok?: boolean; user?: UserProfile; error?: string } | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as { ok?: boolean; user?: UserProfile; error?: string };
      } catch {
        data = null;
      }
    }
    if (shouldFallbackToLocal(res.status, data !== null)) {
      return updateLocalPassword();
    }
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Could not save password right now.' };
    }
    const existingOwned = getCachedPurchasedItems(data.user.id);
    const hydrated: UserProfile = { ...data.user, purchasedItems: existingOwned };
    saveCachedUserProfile(hydrated);
    return { ok: true, user: hydrated };
  } catch {
    return updateLocalPassword();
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
    if (res.status === 404 || res.status === 405) {
      const cached = loadCachedUserProfile();
      return {
        user: cached,
        purchasedIds: cached ? getCachedPurchasedItems(cached.id) : [],
        orders: [],
      };
    }
    if (!res.ok) {
      if (res.status === 401) {
        saveCachedUserProfile(null);
      }
      return { user: null, purchasedIds: [], orders: [] };
    }
    const rawText = await res.text();
    let data: { user?: UserProfile; purchasedIds?: string[]; orders?: UpiOrder[] } | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as {
          user?: UserProfile;
          purchasedIds?: string[];
          orders?: UpiOrder[];
        };
      } catch {
        data = null;
      }
    }
    if (!data) {
      const cached = loadCachedUserProfile();
      return {
        user: cached,
        purchasedIds: cached ? getCachedPurchasedItems(cached.id) : [],
        orders: [],
      };
    }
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
    if (res.status === 404 || res.status === 405) {
      clearAllLocalQubitLabData();
      return { ok: true };
    }
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not delete account data right now.' };
    }
    clearAllLocalQubitLabData();
    return { ok: true };
  } catch {
    clearAllLocalQubitLabData();
    return { ok: true };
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
