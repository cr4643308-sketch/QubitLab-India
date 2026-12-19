import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import nodemailer, { type Transporter } from 'nodemailer';
import bcrypt from 'bcryptjs';
import { CATEGORIES } from './src/data/categories';
import { PRODUCTS } from './src/data/products';
import type { UpiAccountConfig, UpiOrder, UserProfile } from './src/types/store';
import {
  adminOrderActionSchema,
  adminPasswordSchema,
  aiPromptPayloadSchema,
  buildUpiDeepLink,
  calculateDiscountedTotal,
  createOrderSchema,
  detectContactType,
  formatOrderId,
  passwordLoginSchema,
  passwordSchema,
  sendOtpSchema,
  setPasswordSchema,
  submitUtrSchema,
  supportPayloadSchema,
  upiAccountAddSchema,
  upiAccountToggleSchema,
  usernameSchema,
  UTR_REGEX,
  verifyOtpSchema,
  webShownNameSchema,
} from './src/utils/pricing';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral CSPRNG fallbacks keep dev/preview secure without hardcoding secrets in code.
// Set SESSION_SECRET and UPI_WEBHOOK_SECRET in production environment secrets.
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const UPI_WEBHOOK_SECRET =
  process.env.UPI_WEBHOOK_SECRET?.trim() || crypto.randomBytes(24).toString('hex');

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30-day persistent user session
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12-hour admin session
const ORDER_TTL_MS = 10 * 60 * 1000; // 10-minute payment expiry timer
const OTP_TTL_MS = 5 * 60 * 1000; // 5-minute OTP expiry
const USER_COOKIE_NAME = 'ql_session';
const ADMIN_COOKIE_NAME = 'ql_admin';

// Reversible toggle: set OTP_SYSTEM_PAUSED=false in env to resume 6-digit OTP verification.
const OTP_SYSTEM_PAUSED = (process.env.OTP_SYSTEM_PAUSED ?? 'true').toLowerCase() !== 'false';

// Merchant UPI configuration (defaults cleanly for testing; override via env)
const UPI_PRIMARY_ID = process.env.UPI_PRIMARY_ID?.trim() || '9279225020@ibl';
const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME?.trim() || 'Archana Kumari';

function initUpiAccounts(): UpiAccountConfig[] {
  const list: UpiAccountConfig[] = [
    {
      id: 'upi-primary',
      upiId: UPI_PRIMARY_ID,
      label: 'Primary Merchant',
      active: true,
    },
  ];
  const extras = (process.env.UPI_BACKUP_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== UPI_PRIMARY_ID);
  extras.forEach((upiId, idx) => {
    list.push({
      id: `upi-backup-${idx + 1}`,
      upiId,
      label: `Backup #${idx + 1}`,
      active: true,
    });
  });
  return list;
}

const upiAccounts: UpiAccountConfig[] = initUpiAccounts();
let upiRotationIndex = 0;

function pickNextActiveUpiAccount(): UpiAccountConfig {
  const active = upiAccounts.filter((acc) => acc.active);
  if (active.length === 0) {
    return upiAccounts[0];
  }
  const chosen = active[upiRotationIndex % active.length];
  upiRotationIndex = (upiRotationIndex + 1) % active.length;
  return chosen;
}

// Server-authoritative product & category lookup maps
// Suggested DB indexes when migrating to Postgres/Firestore:
// - users(username) UNIQUE, users(email) UNIQUE, users(phone) UNIQUE
// - orders(order_id) UNIQUE, orders(user_id, product_id, status), orders(utr) UNIQUE
// - otp_challenges(id), otp_challenges(expires_at)
// - support_tickets(created_at DESC)
const PRODUCT_CATALOG = new Map(PRODUCTS.map((p) => [p.id, p]));
const CATEGORY_MAP_SERVER = new Map(CATEGORIES.map((c) => [c.id, c]));
const CATEGORY_PRODUCT_COUNTS = PRODUCTS.reduce<Record<string, number>>((acc, p) => {
  acc[p.categoryId] = (acc[p.categoryId] ?? 0) + 1;
  return acc;
}, {});

function logServerEvent(
  level: 'info' | 'warn' | 'error',
  event: string,
  meta?: Record<string, string | number | boolean>
): void {
  if (isProduction && level === 'info') return;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta ?? {}),
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

// =========================================================================
// IN-MEMORY STORES (Replace with Postgres / Firestore in production)
// =========================================================================
interface ServerUserRecord {
  id: string;
  username: string;
  webShownName: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  authProvider?: 'otp' | 'password' | 'google';
  role: 'student';
  createdAt: string;
}

interface SessionPayload {
  sub: string;
  username: string;
  webShownName: string;
  role: 'student' | 'admin';
  iat: number;
  exp: number;
  jti: string;
}

interface OtpChallengeRecord {
  id: string;
  mode: 'login' | 'signup';
  contactType: 'email' | 'phone';
  contactNormalized: string;
  username?: string;
  webShownName?: string;
  secondaryEmail?: string;
  passwordHash?: string;
  otpSalt: string;
  otpHash: string;
  attemptsLeft: number;
  expiresAt: number;
}

interface RequestWithRaw extends Request {
  rawBody?: Buffer;
  auth?: SessionPayload;
  adminAuth?: SessionPayload;
}

const usersById = new Map<string, ServerUserRecord>();
const userIdByUsername = new Map<string, string>();
const userIdByEmail = new Map<string, string>();
const userIdByPhone = new Map<string, string>();
const purchasesByUserId = new Map<string, Set<string>>();
const ordersById = new Map<string, UpiOrder>();
const usedUtrs = new Set<string>(); // Global UNIQUE constraint preventing UTR replay fraud
const revokedSessionIds = new Set<string>();
const otpChallenges = new Map<string, OtpChallengeRecord>();
const supportTickets: Array<{
  id: string;
  subject: string;
  message: string;
  userId: string | null;
  createdAt: string;
}> = [];

// Admin credential state: env ADMIN_PASSCODE overrides any one-time claimed hash
let claimedAdminCred: { salt: string; hash: string } | null = null;

function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE?.trim()) || claimedAdminCred !== null;
}

// Clean expired OTP challenges periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, rec] of otpChallenges) {
    if (now > rec.expiresAt) otpChallenges.delete(id);
  }
}, 60 * 1000).unref?.();

function stripControlChars(value: string, allowNewlines = false): string {
  if (allowNewlines) {
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  }
  return value.replace(/[\u0000-\u001F\u007F]/g, '');
}

function hashSecret(secret: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifySecret(secret: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(rawToken: string): T | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeStringEqual(providedSig, expectedSig)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function verifySessionToken(rawToken: string, expectedRole: 'student' | 'admin'): SessionPayload | null {
  const parsed = verifySignedPayload<SessionPayload>(rawToken);
  if (
    !parsed ||
    typeof parsed.sub !== 'string' ||
    typeof parsed.jti !== 'string' ||
    typeof parsed.exp !== 'number'
  ) {
    return null;
  }
  if (parsed.role !== expectedRole) return null;
  if (Date.now() > parsed.exp) return null;
  if (revokedSessionIds.has(parsed.jti)) return null;
  return parsed;
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const piece of raw.split(';')) {
    const idx = piece.indexOf('=');
    if (idx <= 0) continue;
    const key = piece.slice(0, idx).trim();
    const val = piece.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

// Emit cross-site iframe compatible HttpOnly cookie (Partitioned + SameSite=None + Secure)
function setAuthCookie(res: Response, name: string, token: string, maxAgeSec: number): void {
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ];
  res.append('Set-Cookie', parts.join('; '));
}

function clearAuthCookie(res: Response, name: string): void {
  const parts = [
    `${name}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ];
  res.append('Set-Cookie', parts.join('; '));
}

function extractSessionFromRequest(req: Request, role: 'student' | 'admin'): { token: string | null; viaCookie: boolean } {
  const header = req.headers.authorization;
  if (role === 'student' && header?.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token.length > 0 && token.length < 2048) {
      return { token, viaCookie: false };
    }
  }
  const cookies = parseCookies(req);
  const cookieName = role === 'admin' ? ADMIN_COOKIE_NAME : USER_COOKIE_NAME;
  const token = cookies[cookieName] ?? null;
  return { token, viaCookie: Boolean(token) };
}

function isSameOriginOrCustomHeader(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'QubitLab') return true;
  const origin = req.headers.origin;
  if (!origin) return true;
  return isOriginAllowed(origin, req);
}

function requireAuth(req: RequestWithRaw, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractSessionFromRequest(req, 'student');
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !isSameOriginOrCustomHeader(req)) {
    res.status(403).json({ error: 'Cross-site request blocked.' });
    return;
  }
  const session = verifySessionToken(token, 'student');
  if (!session) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.auth = session;
  next();
}

function requireAdmin(req: RequestWithRaw, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractSessionFromRequest(req, 'admin');
  if (!token) {
    res.status(401).json({ error: 'Admin verification required.' });
    return;
  }
  if (viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !isSameOriginOrCustomHeader(req)) {
    res.status(403).json({ error: 'Cross-site request blocked.' });
    return;
  }
  const session = verifySessionToken(token, 'admin');
  if (!session) {
    res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
    return;
  }
  req.adminAuth = session;
  next();
}

function toPublicUser(rec: ServerUserRecord): UserProfile {
  return {
    id: rec.id,
    username: rec.username,
    webShownName: rec.webShownName,
    email: rec.email,
    phone: rec.phone,
    role: rec.role,
    purchasedItems: Array.from(purchasesByUserId.get(rec.id) ?? []),
    hasPassword: Boolean(rec.passwordHash),
    authProvider: rec.authProvider,
    createdAt: rec.createdAt,
  };
}

function expireOrderIfNeeded(order: UpiOrder): UpiOrder {
  if (order.status === 'CREATED' && Date.now() > order.expiresAt) {
    order.status = 'EXPIRED';
    order.updatedAt = new Date().toISOString();
  }
  return order;
}

function findUserOrdersForProduct(userId: string, productId: string): UpiOrder[] {
  const results: UpiOrder[] = [];
  for (const order of ordersById.values()) {
    if (order.userId === userId && order.productId === productId) {
      results.push(expireOrderIfNeeded(order));
    }
  }
  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function createOrderId(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  const bytes = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  const candidate = formatOrderId(suffix);
  return ordersById.has(candidate) ? createOrderId() : candidate;
}

// =========================================================================
// RATE LIMITER (SLIDING WINDOW, ZERO EXTERNAL DEPS)
// =========================================================================
function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
  keyFn?: (req: Request) => string;
}) {
  const buckets = new Map<string, number[]>();

  setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, hits] of buckets) {
      const kept = hits.filter((ts) => ts > cutoff);
      if (kept.length === 0) buckets.delete(key);
      else buckets.set(key, kept);
    }
  }, Math.min(options.windowMs, 5 * 60 * 1000)).unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const custom = options.keyFn ? `:${options.keyFn(req)}` : '';
    const key = `${clientIp}:${req.baseUrl}${req.path}${custom}`;
    const hits = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (hits.length >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((hits[0] + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }

    hits.push(now);
    buckets.set(key, hits);
    next();
  };
}

// =========================================================================
// STRICT CORS ALLOWLIST (NO WILDCARD * ON API ROUTES)
// =========================================================================
function buildAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const add = (raw?: string) => {
    if (!raw) return;
    for (const item of raw.split(',')) {
      const trimmed = item.trim();
      if (!trimmed) continue;
      try {
        const u = new URL(trimmed);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          set.add(u.origin);
        }
      } catch {
        // ignore invalid origin entries
      }
    }
  };
  add(process.env.APP_URL);
  add(process.env.ALLOWED_ORIGINS);
  if (!isProduction) {
    set.add(`http://localhost:${PORT}`);
    set.add(`http://127.0.0.1:${PORT}`);
  }
  return set;
}

const ALLOWED_ORIGINS = buildAllowedOrigins();

function isOriginAllowed(origin: string, req: Request): boolean {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const activeHost = forwardedHost || req.headers.host || '';
    if (activeHost && parsed.host === activeHost) return true;
  } catch {
    return false;
  }
  return false;
}

// =========================================================================
// OPTIONAL EMAIL / SMS OTP DELIVERY PROVIDERS
// =========================================================================
let cachedGmailTransporter: {
  user: string;
  pass: string;
  transporter: Transporter;
} | null = null;

function stripHeaderControlChars(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

function getGmailTransporter(): { user: string; transporter: Transporter } | null {
  const user = stripHeaderControlChars(process.env.GMAIL_USER || '');
  // Allow 16-char Google App Passwords pasted with spaces (e.g. "abcd efgh ijkl mnop").
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) return null;

  if (
    cachedGmailTransporter &&
    cachedGmailTransporter.user === user &&
    cachedGmailTransporter.pass === pass
  ) {
    return { user, transporter: cachedGmailTransporter.transporter };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  cachedGmailTransporter = { user, pass, transporter };
  return { user, transporter };
}

const unsubscribedEmails = new Set<string>();

function buildUnsubscribeToken(email: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`ql-unsub:${email.toLowerCase().trim()}`)
    .digest('hex')
    .slice(0, 32);
}

function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token || token.length !== 32) return false;
  const expected = buildUnsubscribeToken(email);
  return timingSafeStringEqual(expected, token);
}

function buildUnsubscribeUrl(email: string): string {
  const base =
    (process.env.APP_URL || process.env.VITE_SITE_URL || 'http://localhost:3000')
      .trim()
      .replace(/\/+$/, '');
  const token = buildUnsubscribeToken(email);
  return `${base}/api/email/unsubscribe?email=${encodeURIComponent(email.toLowerCase().trim())}&token=${encodeURIComponent(token)}`;
}

function escapeHtmlBasic(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildQubitLabOtpEmailHtml(otp: string, unsubscribeUrl: string): string {
  const spacedOtp = otp.split('').join(' ');
  const safeUnsub = escapeHtmlBasic(unsubscribeUrl);
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>QubitLab Verification Code</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#09090b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7;box-shadow:0 10px 30px rgba(9,9,11,0.08);">
            <tr>
              <td style="background-color:#09090b;padding:24px 28px;border-bottom:3px solid #a3e635;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">
                      Qubit<span style="color:#a3e635;">Lab</span>
                    </td>
                    <td align="right" style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#a1a1aa;">
                      Secure OTP
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 28px 28px 28px;background-color:#ffffff;">
                <h1 style="margin:0 0 10px 0;font-size:20px;font-weight:700;letter-spacing:-0.01em;color:#09090b;">
                  Your verification code
                </h1>
                <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#52525b;">
                  Use the 6-digit code below to verify your email address and sign in to your QubitLab account.
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                  <tr>
                    <td align="center" style="background-color:#a3e635;border-radius:12px;padding:18px 16px;">
                      <span style="display:inline-block;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:0.14em;color:#09090b;line-height:1;">
                        ${spacedOtp}
                      </span>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px 0;font-size:13px;line-height:1.5;color:#27272a;">
                  This code expires in <strong>5 minutes</strong>.
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0 0 0;border-top:1px solid #e4e4e7;">
                  <tr>
                    <td style="padding-top:16px;font-size:12px;line-height:1.5;color:#52525b;">
                      <strong style="color:#09090b;">Security notice:</strong> Do not share this code with anyone. QubitLab will never ask for your verification code by phone or message.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#fafafa;padding:16px 28px;border-top:1px solid #e4e4e7;font-size:11px;color:#52525B;text-align:center;line-height:1.6;">
                Sent by QubitLab &bull; India &bull; support@qubitlab.in<br />
                Don&rsquo;t want product updates or non-essential emails?
                <a href="${safeUnsub}" style="color:#3f6212;font-weight:600;text-decoration:underline;">Unsubscribe in one click</a>.
                <br />
                <span style="font-size:10px;">(Requested login OTPs are transactional security messages.)</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

interface OtpDeliveryResult {
  ok: boolean;
  reason?: 'missing_env' | 'invalid_input' | 'smtp_error' | 'sms_error';
  errorMessage?: string;
}

function scrubSecretFromError(message: string, secret?: string): string {
  if (!secret || secret.length < 4) return message;
  return message.split(secret).join('[REDACTED]');
}

async function tryDeliverEmailOtp(email: string, otp: string): Promise<OtpDeliveryResult> {
  if (!/^\d{6}$/.test(otp)) {
    return {
      ok: false,
      reason: 'invalid_input',
      errorMessage: 'Generated OTP code was invalid. Please try again.',
    };
  }
  const gmail = getGmailTransporter();
  if (!gmail) {
    console.error('OTP_SEND_ERROR: Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variable.');
    return { ok: false, reason: 'missing_env' };
  }

  const from =
    stripHeaderControlChars(process.env.EMAIL_FROM || '') || `QubitLab <${gmail.user}>`;
  const to = stripHeaderControlChars(email);
  if (!to) {
    return {
      ok: false,
      reason: 'invalid_input',
      errorMessage: 'Recipient email address is invalid.',
    };
  }
  const unsubscribeUrl = buildUnsubscribeUrl(to);

  try {
    await gmail.transporter.sendMail({
      from,
      to,
      subject: `${otp} is your QubitLab verification code`,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      text: `Your QubitLab 6-digit verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.\n\nUnsubscribe from non-transactional QubitLab emails: ${unsubscribeUrl}`,
      html: buildQubitLabOtpEmailHtml(otp, unsubscribeUrl),
    });
    return { ok: true };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const rawPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    const safeMsg = scrubSecretFromError(rawMsg, rawPass);
    console.error('OTP_SEND_ERROR:', safeMsg);
    logServerEvent('warn', 'otp.email_provider_error');
    const isAuthErr =
      /EAUTH|535|Invalid login|BadCredentials|Username and Password not accepted/i.test(safeMsg);
    return {
      ok: false,
      reason: 'smtp_error',
      errorMessage: isAuthErr
        ? 'Gmail SMTP auth failed — check GMAIL_USER & GMAIL_APP_PASSWORD (use a 16-char Google App Password with 2-Step Verification enabled).'
        : `Gmail SMTP delivery failed: ${safeMsg.slice(0, 180)}`,
    };
  }
}

async function tryDeliverSmsOtp(phoneNormalized: string, otp: string): Promise<OtpDeliveryResult> {
  const apiKey = process.env.FAST2SMS_API_KEY?.trim();
  if (!apiKey) {
    console.error('OTP_SEND_ERROR: Missing FAST2SMS_API_KEY environment variable.');
    return { ok: false, reason: 'missing_env' };
  }
  const tenDigits = phoneNormalized.replace(/^\+91/, '');
  // Standard WebOTP format so Android Chrome / OS autofill detects the 6-digit code automatically
  const smsMessage = `Your QubitLab OTP is ${otp}. Valid for 5 minutes.\n\n@qubitlab-india.vercel.app #${otp}`;
  try {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message: smsMessage,
        language: 'english',
        numbers: tenDigits,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const safeErr = scrubSecretFromError(errBody.slice(0, 180), apiKey);
      console.error('OTP_SEND_ERROR:', `SMS provider HTTP ${res.status}`, safeErr);
      logServerEvent('warn', 'otp.sms_provider_error');
      return {
        ok: false,
        reason: 'sms_error',
        errorMessage: `SMS OTP delivery failed (HTTP ${res.status}). Check FAST2SMS_API_KEY or use Email OTP.`,
      };
    }
    return { ok: true };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = scrubSecretFromError(rawMsg, apiKey);
    console.error('OTP_SEND_ERROR:', safeMsg);
    logServerEvent('warn', 'otp.sms_provider_error');
    return {
      ok: false,
      reason: 'sms_error',
      errorMessage: `SMS OTP delivery failed: ${safeMsg.slice(0, 180)}`,
    };
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)'
  );
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  const scriptSrcs = ["'self'", "'unsafe-inline'"];
  if (!isProduction) scriptSrcs.push("'unsafe-eval'");
  const connectSrcs = [
    "'self'",
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
  ];
  const frameSrcs = ["'self'"];
  const cspDirectives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src ${scriptSrcs.join(' ')}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    `connect-src ${connectSrcs.join(' ')}`,
    `frame-src ${frameSrcs.join(' ')}`,
    "frame-ancestors 'self' https://*.google.com https://*.googleapis.com https://*.aistudio.google.com https://*.run.app",
  ];
  res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
  next();
});

// Strict CORS guard for /api/*
app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!isOriginAllowed(origin, req)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, Accept, X-Requested-With, X-QubitLab-Signature'
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(
  '/api',
  createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 140,
    message: 'Too many requests. Please slow down and try again shortly.',
  })
);

// Preserve rawBody for HMAC-SHA256 webhook signature verification
app.use(
  express.json({
    limit: '64kb',
    verify: (req: RequestWithRaw, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Specific strict rate limiters
const otpSendRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 3,
  message: 'Maximum 3 OTP requests per 10 minutes. Please wait before requesting another code.',
  keyFn: (req) => String(req.body?.contact ?? '').toLowerCase().slice(0, 60),
});

const otpVerifyRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 12,
  message: 'Too many OTP verification attempts. Please wait a few minutes.',
});

const directSignupRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 8,
  message: 'Too many sign-up attempts. Please wait a few minutes and try again.',
});

const upiOrderRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many payment order attempts. Please wait a few minutes and try again.',
});

const upiUtrRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many UTR submissions. Please wait 10 minutes before trying again.',
});

const adminAuthRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: 'Too many admin sign-in attempts. Please wait a few minutes.',
});

const aiRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 15,
  message: 'QubitAI rate limit reached. Please wait a moment before asking again.',
});

const supportRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many support messages submitted. Please try again later.',
});

// =========================================================================
// PUBLIC CACHED CATALOG (STALE-WHILE-REVALIDATE)
// =========================================================================
app.get('/api/catalog', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  res.json({
    categories: CATEGORIES.map((c) => ({
      ...c,
      productCount: CATEGORY_PRODUCT_COUNTS[c.id] ?? 0,
    })),
    products: PRODUCTS,
  });
});

// =========================================================================
// UNIFIED EMAIL / MOBILE 6-DIGIT OTP & PASSWORD AUTH
// =========================================================================
const passwordLoginRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 10,
  message: 'Too many login attempts. Please wait a few minutes and try again.',
});

function issueUserSession(res: Response, user: ServerUserRecord): void {
  const now = Date.now();
  const token = signToken({
    sub: user.id,
    username: user.username,
    webShownName: user.webShownName,
    role: 'student',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  });
  setAuthCookie(res, USER_COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000));
}

app.get('/api/auth/config', (_req, res) => {
  res.json({ otpPaused: OTP_SYSTEM_PAUSED });
});

app.post('/api/auth/signup-direct', directSignupRateLimit, async (req, res) => {
  if (!OTP_SYSTEM_PAUSED) {
    res.status(403).json({
      ok: false,
      error: 'Direct sign-up is disabled while OTP verification is active.',
    });
    return;
  }

  let rawBody: unknown = req.body ?? {};
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
      return;
    }
  }

  const parsed = sendOtpSchema.safeParse({
    ...(typeof rawBody === 'object' && rawBody !== null ? rawBody : {}),
    mode: 'signup',
  });
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: parsed.error.issues[0]?.message || 'Invalid sign-up details.',
    });
    return;
  }

  const { contact, secondaryEmail, password } = parsed.data;
  const detected = detectContactType(contact);
  if (detected.type === 'invalid') {
    res.status(400).json({
      ok: false,
      error: 'Enter a valid Email address or 10-digit Indian mobile number.',
    });
    return;
  }

  const uCheck = usernameSchema.safeParse(parsed.data.username);
  if (!uCheck.success) {
    res.status(400).json({ ok: false, error: uCheck.error.issues[0]?.message || 'Invalid username.' });
    return;
  }
  const nCheck = webShownNameSchema.safeParse(parsed.data.webShownName);
  if (!nCheck.success) {
    res.status(400).json({
      ok: false,
      error: nCheck.error.issues[0]?.message || 'Invalid display name.',
    });
    return;
  }
  const pCheck = passwordSchema.safeParse(password);
  if (!pCheck.success) {
    res.status(400).json({
      ok: false,
      error: pCheck.error.issues[0]?.message || 'Create a password with at least 8 characters.',
    });
    return;
  }

  let cleanSecondaryEmail: string | undefined;
  if (secondaryEmail) {
    const sec = detectContactType(secondaryEmail);
    if (sec.type !== 'email') {
      res.status(400).json({ ok: false, error: 'Secondary email address looks invalid.' });
      return;
    }
    cleanSecondaryEmail = sec.normalized;
  }

  const cleanUsername = uCheck.data;
  const cleanDisplayName = stripControlChars(nCheck.data, false).trim();

  if (userIdByUsername.has(cleanUsername)) {
    res.status(409).json({ ok: false, error: `Username @${cleanUsername} is already taken.` });
    return;
  }
  if (detected.type === 'email' && userIdByEmail.has(detected.normalized)) {
    res.status(409).json({
      ok: false,
      error: 'This email is already registered. Please switch to Login.',
    });
    return;
  }
  if (detected.type === 'phone' && userIdByPhone.has(detected.normalized)) {
    res.status(409).json({
      ok: false,
      error: 'This mobile number is already registered. Please switch to Login.',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(pCheck.data, 12);
  const id = crypto.randomUUID();
  const email = detected.type === 'email' ? detected.normalized : cleanSecondaryEmail;
  const phone = detected.type === 'phone' ? detected.normalized : undefined;

  const user: ServerUserRecord = {
    id,
    username: cleanUsername,
    webShownName: cleanDisplayName,
    email,
    phone,
    passwordHash,
    authProvider: 'password',
    role: 'student',
    createdAt: new Date().toISOString(),
  };

  usersById.set(id, user);
  userIdByUsername.set(user.username, id);
  if (email) userIdByEmail.set(email, id);
  if (phone) userIdByPhone.set(phone, id);
  purchasesByUserId.set(id, new Set());
  logServerEvent('info', 'auth.signup_direct', { channel: detected.type });

  issueUserSession(res, user);
  res.json({
    ok: true,
    isSignup: true,
    user: toPublicUser(user),
    purchasedIds: [],
  });
});

app.post('/api/auth/send-otp', otpSendRateLimit, async (req, res) => {
  if (OTP_SYSTEM_PAUSED) {
    res.status(503).json({
      ok: false,
      paused: true,
      error: 'OTP verification is temporarily paused. Please sign up or log in with your password.',
    });
    return;
  }
  let rawBody: unknown = req.body ?? {};
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  }
  const parsed = sendOtpSchema.safeParse(rawBody);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid OTP request.' });
    return;
  }

  const { mode, contact, secondaryEmail, password } = parsed.data;

  const detected = detectContactType(contact);
  if (detected.type === 'invalid') {
    res.status(400).json({
      error: 'Enter a valid Email address or 10-digit Indian mobile number.',
    });
    return;
  }

  let cleanUsername: string | undefined;
  let cleanDisplayName: string | undefined;
  let cleanSecondaryEmail: string | undefined;
  let passwordHash: string | undefined;

  if (secondaryEmail) {
    const sec = detectContactType(secondaryEmail);
    if (sec.type !== 'email') {
      res.status(400).json({ error: 'Secondary email address looks invalid.' });
      return;
    }
    cleanSecondaryEmail = sec.normalized;
  }

  if (mode === 'signup') {
    const uCheck = usernameSchema.safeParse(parsed.data.username);
    if (!uCheck.success) {
      res.status(400).json({ error: uCheck.error.issues[0]?.message || 'Invalid username.' });
      return;
    }
    const nCheck = webShownNameSchema.safeParse(parsed.data.webShownName);
    if (!nCheck.success) {
      res.status(400).json({ error: nCheck.error.issues[0]?.message || 'Invalid display name.' });
      return;
    }
    if (password) {
      const pCheck = passwordSchema.safeParse(password);
      if (!pCheck.success) {
        res.status(400).json({ error: pCheck.error.issues[0]?.message || 'Invalid password.' });
        return;
      }
      passwordHash = await bcrypt.hash(pCheck.data, 12);
    }

    cleanUsername = uCheck.data;
    cleanDisplayName = stripControlChars(nCheck.data, false).trim();

    if (userIdByUsername.has(cleanUsername)) {
      res.status(409).json({ error: `Username @${cleanUsername} is already taken.` });
      return;
    }
    if (detected.type === 'email' && userIdByEmail.has(detected.normalized)) {
      res.status(409).json({ error: 'This email is already registered. Please switch to Login.' });
      return;
    }
    if (detected.type === 'phone' && userIdByPhone.has(detected.normalized)) {
      res.status(409).json({
        error: 'This mobile number is already registered. Please switch to Login.',
      });
      return;
    }
  } else {
    // Login mode: verify account exists by contact
    const existingId =
      detected.type === 'email'
        ? userIdByEmail.get(detected.normalized)
        : userIdByPhone.get(detected.normalized);
    if (!existingId) {
      res.status(404).json({
        error: 'No account found with this Email/Mobile. Please switch to Sign Up first.',
      });
      return;
    }
    const existing = usersById.get(existingId)!;
    cleanUsername = existing.username;
    cleanDisplayName = existing.webShownName;
  }

  // Generate cryptographically random 6-digit OTP & hash with scrypt
  const otp = String(crypto.randomInt(100000, 1000000));
  const { salt, hash } = hashSecret(otp);
  const challengeId = crypto.randomUUID();

  otpChallenges.set(challengeId, {
    id: challengeId,
    mode,
    contactType: detected.type,
    contactNormalized: detected.normalized,
    username: cleanUsername,
    webShownName: cleanDisplayName,
    secondaryEmail: cleanSecondaryEmail,
    passwordHash,
    otpSalt: salt,
    otpHash: hash,
    attemptsLeft: 5,
    expiresAt: Date.now() + OTP_TTL_MS,
  });

  const delivery =
    detected.type === 'email'
      ? await tryDeliverEmailOtp(detected.normalized, otp)
      : await tryDeliverSmsOtp(detected.normalized, otp);

  logServerEvent('info', 'auth.otp_sent', {
    mode,
    channel: detected.type,
    delivered: delivery.ok,
    reason: delivery.reason || 'ok',
  });

  if (!delivery.ok && delivery.reason !== 'missing_env') {
    otpChallenges.delete(challengeId);
    res.status(502).json({
      ok: false,
      error:
        delivery.errorMessage ||
        'OTP delivery failed. Please check server mail/SMS configuration and try again.',
    });
    return;
  }

  if (!delivery.ok && delivery.reason === 'missing_env') {
    res.json({
      ok: true,
      challengeId,
      channel: detected.type,
      maskedTarget: detected.display,
      expiresInSec: Math.floor(OTP_TTL_MS / 1000),
      deliveredVia: 'preview',
      previewOtp: otp,
      previewNotice:
        detected.type === 'email'
          ? 'Preview Mode OTP — set GMAIL_USER & GMAIL_APP_PASSWORD for real email delivery.'
          : 'Preview Mode OTP — set FAST2SMS_API_KEY for real SMS delivery.',
    });
    return;
  }

  res.json({
    ok: true,
    challengeId,
    channel: detected.type,
    maskedTarget: detected.display,
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    deliveredVia: detected.type === 'email' ? 'email' : 'sms',
  });
});

app.post('/api/auth/verify-otp', otpVerifyRateLimit, (req, res) => {
  if (OTP_SYSTEM_PAUSED) {
    res.status(503).json({
      ok: false,
      paused: true,
      error: 'OTP verification is temporarily paused. Please sign up or log in with your password.',
    });
    return;
  }
  const parsed = verifyOtpSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid OTP submission.' });
    return;
  }

  const challenge = otpChallenges.get(parsed.data.challengeId);
  if (!challenge) {
    res.status(400).json({ error: 'OTP challenge expired or invalid. Please request a new code.' });
    return;
  }

  if (Date.now() > challenge.expiresAt) {
    otpChallenges.delete(challenge.id);
    res.status(400).json({ error: 'Your 6-digit OTP expired. Please request a fresh code.' });
    return;
  }

  if (challenge.attemptsLeft <= 0) {
    otpChallenges.delete(challenge.id);
    res.status(429).json({ error: 'Too many wrong attempts. Please request a new OTP.' });
    return;
  }

  const valid = verifySecret(parsed.data.otp, challenge.otpSalt, challenge.otpHash);
  if (!valid) {
    challenge.attemptsLeft -= 1;
    if (challenge.attemptsLeft <= 0) {
      otpChallenges.delete(challenge.id);
      res.status(429).json({ error: 'Too many wrong attempts. Challenge locked; request a new OTP.' });
      return;
    }
    res.status(401).json({
      error: `Incorrect OTP. ${challenge.attemptsLeft} attempt${challenge.attemptsLeft === 1 ? '' : 's'} remaining.`,
    });
    return;
  }

  // Consume OTP challenge atomically
  otpChallenges.delete(challenge.id);

  let user: ServerUserRecord | undefined;
  if (challenge.mode === 'signup') {
    const id = crypto.randomUUID();
    const email =
      challenge.contactType === 'email' ? challenge.contactNormalized : challenge.secondaryEmail;
    const phone = challenge.contactType === 'phone' ? challenge.contactNormalized : undefined;
    user = {
      id,
      username: challenge.username!,
      webShownName: challenge.webShownName!,
      email,
      phone,
      passwordHash: challenge.passwordHash,
      authProvider: challenge.passwordHash ? 'password' : 'otp',
      role: 'student',
      createdAt: new Date().toISOString(),
    };
    usersById.set(id, user);
    userIdByUsername.set(user.username, id);
    if (email) userIdByEmail.set(email, id);
    if (phone) userIdByPhone.set(phone, id);
    purchasesByUserId.set(id, new Set());
    logServerEvent('info', 'auth.signup_verified', { channel: challenge.contactType });
  } else {
    const existingId =
      challenge.contactType === 'email'
        ? userIdByEmail.get(challenge.contactNormalized)
        : userIdByPhone.get(challenge.contactNormalized);
    user = existingId ? usersById.get(existingId) : undefined;
    if (!user) {
      res.status(404).json({ error: 'Account no longer exists. Please sign up.' });
      return;
    }
    logServerEvent('info', 'auth.login_verified', { channel: challenge.contactType });
  }

  issueUserSession(res, user);
  res.json({
    ok: true,
    isSignup: challenge.mode === 'signup',
    user: toPublicUser(user),
    purchasedIds: Array.from(purchasesByUserId.get(user.id) ?? []),
  });
});

app.post('/api/auth/login-password', passwordLoginRateLimit, async (req, res) => {
  const parsed = passwordLoginSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login details.' });
    return;
  }

  const { identifier, password } = parsed.data;

  // Match by email, Indian mobile number, or @username
  const trimmed = identifier.trim();
  const detected = detectContactType(trimmed);
  let userId: string | undefined;
  if (detected.type === 'email') {
    userId = userIdByEmail.get(detected.normalized);
  } else if (detected.type === 'phone') {
    userId = userIdByPhone.get(detected.normalized);
  } else {
    const cleanUsername = trimmed.toLowerCase().replace(/^@+/, '');
    userId = userIdByUsername.get(cleanUsername);
  }

  const user = userId ? usersById.get(userId) : undefined;
  if (!user) {
    res.status(401).json({
      error: 'No matching account found. Check your details or switch to Sign Up.',
    });
    return;
  }

  if (!user.passwordHash) {
    res.status(401).json({
      error: 'This account uses OTP or Google login. Please log in with OTP or Gmail, then set a password.',
    });
    return;
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    res.status(401).json({ error: 'Incorrect password. Please try again.' });
    return;
  }

  issueUserSession(res, user);
  logServerEvent('info', 'auth.password_login');
  res.json({
    ok: true,
    isSignup: false,
    user: toPublicUser(user),
    purchasedIds: Array.from(purchasesByUserId.get(user.id) ?? []),
  });
});

app.post('/api/auth/set-password', requireAuth, async (req: RequestWithRaw, res) => {
  const parsed = setPasswordSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
    return;
  }
  const user = usersById.get(req.auth!.sub);
  if (!user) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  user.passwordHash = await bcrypt.hash(parsed.data.password, 12);
  logServerEvent('info', 'auth.password_set');
  res.json({
    ok: true,
    user: toPublicUser(user),
  });
});

app.get('/api/auth/me', requireAuth, (req: RequestWithRaw, res) => {
  const user = usersById.get(req.auth!.sub);
  if (!user) {
    clearAuthCookie(res, USER_COOKIE_NAME);
    res.status(401).json({ error: 'Session no longer valid. Please sign in again.' });
    return;
  }
  const myOrders = Array.from(ordersById.values())
    .filter((o) => o.userId === user.id)
    .map(expireOrderIfNeeded)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  res.json({
    user: toPublicUser(user),
    purchasedIds: Array.from(purchasesByUserId.get(user.id) ?? []),
    orders: myOrders,
  });
});

app.post('/api/auth/logout', (req: RequestWithRaw, res) => {
  const { token } = extractSessionFromRequest(req, 'student');
  if (token) {
    const parsed = verifySessionToken(token, 'student');
    if (parsed?.jti) revokedSessionIds.add(parsed.jti);
  }
  clearAuthCookie(res, USER_COOKIE_NAME);
  res.json({ ok: true });
});

// =========================================================================
// PRIVACY: ACCOUNT & DATA DELETION + ONE-CLICK EMAIL UNSUBSCRIBE
// =========================================================================
app.post('/api/account/delete-data', requireAuth, (req: RequestWithRaw, res) => {
  const userId = req.auth!.sub;
  const user = usersById.get(userId);
  if (user) {
    userIdByUsername.delete(user.username);
    if (user.email) userIdByEmail.delete(user.email);
    if (user.phone) userIdByPhone.delete(user.phone);
    usersById.delete(userId);
  }
  purchasesByUserId.delete(userId);
  for (const [orderId, order] of ordersById.entries()) {
    if (order.userId === userId) {
      ordersById.delete(orderId);
    }
  }
  const { token } = extractSessionFromRequest(req, 'student');
  if (token) {
    const parsed = verifySessionToken(token, 'student');
    if (parsed?.jti) revokedSessionIds.add(parsed.jti);
  }
  clearAuthCookie(res, USER_COOKIE_NAME);
  logServerEvent('info', 'account.data_deleted');
  res.json({ ok: true });
});

app.get('/api/email/unsubscribe', (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const token = String(req.query.token || '').trim();
  const valid = Boolean(email && token && verifyUnsubscribeToken(email, token));
  if (valid) {
    unsubscribedEmails.add(email);
    logServerEvent('info', 'email.unsubscribed');
  }
  res
    .status(valid ? 200 : 400)
    .setHeader('Content-Type', 'text/html; charset=utf-8')
    .send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Email Preferences | QubitLab</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#09090b;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;">
    <div style="max-width:420px;width:100%;background:#111114;border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:28px;text-align:center;">
      <p style="margin:0 0 12px 0;font-weight:800;font-size:20px;">Qubit<span style="color:#a3e635;">Lab</span></p>
      <h1 style="margin:0 0 10px 0;font-size:18px;">${valid ? 'Unsubscribed from update emails' : 'Invalid unsubscribe link'}</h1>
      <p style="margin:0 0 20px 0;font-size:13px;line-height:1.5;color:#a1a1aa;">${
        valid
          ? 'Your preference has been saved. You will not receive promotional or update emails from QubitLab. Login OTP codes remain active only when you request them.'
          : 'This unsubscribe link is missing or invalid. Contact support@qubitlab.in if you need assistance.'
      }</p>
      <a href="/" style="display:inline-block;background:#a3e635;color:#09090b;text-decoration:none;font-weight:700;font-size:13px;padding:10px 20px;border-radius:999px;">Back to QubitLab</a>
    </div>
  </body>
</html>`);
});

app.post('/api/email/unsubscribe', (req, res) => {
  const email = String(req.query.email || req.body?.email || '').trim().toLowerCase();
  const token = String(req.query.token || req.body?.token || '').trim();
  if (!email || !token || !verifyUnsubscribeToken(email, token)) {
    res.status(400).json({ error: 'Invalid unsubscribe token.' });
    return;
  }
  unsubscribedEmails.add(email);
  logServerEvent('info', 'email.unsubscribed');
  res.json({ ok: true });
});

// =========================================================================
// SELF-HOSTED DIRECT UPI PAYMENT GATEWAY (ANTI-DOUBLE-PAYMENT & IDEMPOTENT)
// =========================================================================
app.get('/api/purchases', requireAuth, (req: RequestWithRaw, res) => {
  const owned = purchasesByUserId.get(req.auth!.sub);
  res.json({ productIds: owned ? Array.from(owned) : [] });
});

app.get('/api/upi/my-orders', requireAuth, (req: RequestWithRaw, res) => {
  const orders = Array.from(ordersById.values())
    .filter((o) => o.userId === req.auth!.sub)
    .map(expireOrderIfNeeded)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ orders });
});

app.post('/api/upi/create-order', upiOrderRateLimit, requireAuth, (req: RequestWithRaw, res) => {
  const parsed = createOrderSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order request.' });
    return;
  }

  const product = PRODUCT_CATALOG.get(parsed.data.productId);
  if (!product) {
    res.status(400).json({ error: 'Invalid product selected.' });
    return;
  }

  const user = usersById.get(req.auth!.sub);
  if (!user) {
    res.status(401).json({ error: 'Please sign in again to continue.' });
    return;
  }

  // Server-enforced idempotency lock: always keyed to authenticated userId + productId
  const idempotencyKey = `${user.id}_${product.id}`;
  const ownedSet = purchasesByUserId.get(user.id) ?? new Set<string>();
  const existingOrders = findUserOrdersForProduct(user.id, product.id);

  // 1) Already Owned / VERIFIED lock — never allow second payment!
  const verifiedOrder = existingOrders.find((o) => o.status === 'VERIFIED');
  if (ownedSet.has(product.id) || verifiedOrder) {
    res.json({
      ok: true,
      alreadyOwned: true,
      order: verifiedOrder ?? null,
    });
    return;
  }

  // 2) Pending Verification lock — do NOT generate a new QR code!
  const pendingOrder = existingOrders.find((o) => o.status === 'PENDING_VERIFICATION');
  if (pendingOrder) {
    res.json({
      ok: true,
      pendingVerification: true,
      order: pendingOrder,
    });
    return;
  }

  // Compute server-authoritative locked amount after referral validation
  const pricing = calculateDiscountedTotal(product.price, parsed.data.referralCode);

  // 3) Reuse unexpired CREATED order if referral matches (prevents duplicate order spam)
  const reusableOrder = existingOrders.find(
    (o) =>
      o.status === 'CREATED' &&
      Date.now() < o.expiresAt &&
      o.lockedAmount === pricing.finalPrice &&
      o.referralCode === pricing.code
  );
  if (reusableOrder) {
    reusableOrder.paymentMethod = parsed.data.method;
    reusableOrder.updatedAt = new Date().toISOString();
    res.json({ ok: true, order: reusableOrder });
    return;
  }

  // 4) Create fresh order-locked QR using next active rotated UPI account
  const account = pickNextActiveUpiAccount();
  const orderId = createOrderId();
  const categoryName = CATEGORY_MAP_SERVER.get(product.categoryId)?.name ?? 'QubitLab Vault';
  const nowIso = new Date().toISOString();

  const order: UpiOrder = {
    orderId,
    userId: user.id,
    username: user.username,
    webShownName: user.webShownName,
    productId: product.id,
    productTitle: product.title,
    categoryName,
    basePrice: product.price,
    discountPercent: pricing.discountPercent,
    lockedAmount: pricing.finalPrice,
    referralCode: pricing.code,
    upiId: account.upiId,
    payeeName: UPI_PAYEE_NAME,
    upiDeepLink: buildUpiDeepLink({
      upiId: account.upiId,
      payeeName: UPI_PAYEE_NAME,
      amount: pricing.finalPrice,
      orderId,
    }),
    status: 'CREATED',
    utr: null,
    paymentMethod: parsed.data.method,
    idempotencyKey,
    createdAt: nowIso,
    expiresAt: Date.now() + ORDER_TTL_MS,
    updatedAt: nowIso,
  };

  ordersById.set(order.orderId, order);
  logServerEvent('info', 'upi.order_created', {
    orderId: order.orderId,
    lockedAmount: order.lockedAmount,
    discountPercent: order.discountPercent,
  });

  res.status(201).json({ ok: true, order });
});

app.get('/api/upi/orders/:orderId', requireAuth, (req: RequestWithRaw, res) => {
  const orderId = String(req.params.orderId || '').trim();
  const order = ordersById.get(orderId);
  if (!order || order.userId !== req.auth!.sub) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  expireOrderIfNeeded(order);
  res.json({ ok: true, order });
});

app.post('/api/upi/submit-utr', upiUtrRateLimit, requireAuth, (req: RequestWithRaw, res) => {
  const parsed = submitUtrSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Enter a valid 12-digit numeric UTR number.',
    });
    return;
  }

  const order = ordersById.get(parsed.data.orderId);
  if (!order || order.userId !== req.auth!.sub) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  expireOrderIfNeeded(order);

  // Permanent one-time order lock: never accept another UTR on PENDING or VERIFIED orders
  if (order.status === 'VERIFIED') {
    res.status(409).json({
      error: 'This order is already verified and unlocked.',
      order,
    });
    return;
  }
  if (order.status === 'PENDING_VERIFICATION') {
    res.status(409).json({
      error: 'A UTR has already been submitted for this order and is awaiting verification.',
      order,
    });
    return;
  }
  if (order.status === 'EXPIRED') {
    res.status(410).json({
      error: 'This order expired. Please generate a fresh QR code to pay.',
      order,
    });
    return;
  }

  // Also double-check product-level lock against duplicate orders
  const siblingOrders = findUserOrdersForProduct(req.auth!.sub, order.productId);
  if (
    siblingOrders.some(
      (s) => s.orderId !== order.orderId && (s.status === 'VERIFIED' || s.status === 'PENDING_VERIFICATION')
    )
  ) {
    res.status(409).json({
      error: 'You already have an active or verified payment for this pack.',
    });
    return;
  }

  // Global duplicate UTR block across ALL orders
  if (usedUtrs.has(parsed.data.utr)) {
    res.status(409).json({
      error: 'This 12-digit UTR has already been submitted on another order.',
    });
    return;
  }

  usedUtrs.add(parsed.data.utr);
  order.utr = parsed.data.utr;
  if (parsed.data.method) order.paymentMethod = parsed.data.method;
  order.status = 'PENDING_VERIFICATION';
  order.updatedAt = new Date().toISOString();

  logServerEvent('info', 'upi.utr_submitted', { orderId: order.orderId });
  res.json({ ok: true, order });
});

// HMAC-SHA256 Protected Webhook for Android SMS-forwarder / UPI Listener auto-verification
app.post('/api/upi/webhook', (req: RequestWithRaw, res) => {
  const sigHeader = String(req.headers['x-qubitlab-signature'] || '').trim();
  const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
  const expectedHex = crypto
    .createHmac('sha256', UPI_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!sigHeader || !timingSafeStringEqual(sigHeader.toLowerCase(), expectedHex.toLowerCase())) {
    logServerEvent('warn', 'upi.webhook_bad_signature');
    res.status(401).json({ error: 'Invalid webhook signature.' });
    return;
  }

  const { orderId, amount, utr } = (req.body ?? {}) as {
    orderId?: unknown;
    amount?: unknown;
    utr?: unknown;
  };

  if (typeof orderId !== 'string' || typeof amount === 'undefined') {
    res.status(400).json({ error: 'Missing orderId or amount.' });
    return;
  }

  const order = ordersById.get(orderId.trim());
  if (!order) {
    res.status(404).json({ error: 'Matching order not found.' });
    return;
  }

  if (order.status === 'VERIFIED') {
    res.json({ ok: true, alreadyVerified: true, orderId: order.orderId });
    return;
  }

  const paidAmount = Number(amount);
  if (!Number.isFinite(paidAmount) || Math.round(paidAmount) !== Math.round(order.lockedAmount)) {
    logServerEvent('warn', 'upi.webhook_amount_mismatch', { orderId: order.orderId });
    res.status(400).json({ error: 'Paid amount does not match locked order amount.' });
    return;
  }

  if (typeof utr === 'string' && utr.trim()) {
    const cleanUtr = utr.trim();
    if (!UTR_REGEX.test(cleanUtr)) {
      res.status(400).json({ error: 'Invalid UTR format in webhook payload.' });
      return;
    }
    if (order.utr && order.utr !== cleanUtr) {
      res.status(409).json({ error: 'UTR mismatch with submitted order UTR.' });
      return;
    }
    if (!order.utr && usedUtrs.has(cleanUtr)) {
      res.status(409).json({ error: 'Duplicate UTR detected.' });
      return;
    }
    usedUtrs.add(cleanUtr);
    order.utr = cleanUtr;
  }

  order.status = 'VERIFIED';
  order.updatedAt = new Date().toISOString();
  const owned = purchasesByUserId.get(order.userId) ?? new Set<string>();
  owned.add(order.productId);
  purchasesByUserId.set(order.userId, owned);

  logServerEvent('info', 'upi.webhook_verified', { orderId: order.orderId });
  res.json({ ok: true, status: 'VERIFIED', orderId: order.orderId });
});

app.get('/api/downloads/:productId', requireAuth, (req: RequestWithRaw, res) => {
  const rawId = typeof req.params.productId === 'string' ? req.params.productId : '';
  const product = PRODUCT_CATALOG.get(rawId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const owned = purchasesByUserId.get(req.auth!.sub);
  if (!owned || !owned.has(product.id)) {
    res.status(403).json({
      error: 'Please complete UPI verification to unlock this download.',
    });
    return;
  }
  res.json({ authorized: true, productId: product.id, title: product.title });
});

// =========================================================================
// PROTECTED ADMIN PAYMENTS DASHBOARD (/api/admin/*)
// =========================================================================
app.get('/api/admin/status', (req: RequestWithRaw, res) => {
  const { token } = extractSessionFromRequest(req, 'admin');
  const valid = token ? Boolean(verifySessionToken(token, 'admin')) : false;
  res.json({
    configured: isAdminConfigured(),
    authenticated: valid,
  });
});

app.post('/api/admin/setup', adminAuthRateLimit, (req, res) => {
  if (isAdminConfigured()) {
    res.status(403).json({ error: 'Admin password is already configured.' });
    return;
  }
  const parsed = adminPasswordSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
    return;
  }
  claimedAdminCred = hashSecret(parsed.data.passcode);
  const now = Date.now();
  const token = signToken({
    sub: 'admin',
    username: 'admin',
    webShownName: 'QubitLab Admin',
    role: 'admin',
    iat: now,
    exp: now + ADMIN_SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  });
  setAuthCookie(res, ADMIN_COOKIE_NAME, token, Math.floor(ADMIN_SESSION_TTL_MS / 1000));
  logServerEvent('info', 'admin.first_run_claimed');
  res.json({ ok: true, authenticated: true });
});

app.post('/api/admin/login', adminAuthRateLimit, (req, res) => {
  if (!isAdminConfigured()) {
    res.status(400).json({ error: 'Please complete first-run admin setup first.' });
    return;
  }
  const parsed = adminPasswordSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your admin passcode.' });
    return;
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const ok = envPasscode
    ? timingSafeStringEqual(parsed.data.passcode, envPasscode)
    : claimedAdminCred
    ? verifySecret(parsed.data.passcode, claimedAdminCred.salt, claimedAdminCred.hash)
    : false;

  if (!ok) {
    res.status(401).json({ error: 'Incorrect admin passcode.' });
    return;
  }

  const now = Date.now();
  const token = signToken({
    sub: 'admin',
    username: 'admin',
    webShownName: 'QubitLab Admin',
    role: 'admin',
    iat: now,
    exp: now + ADMIN_SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  });
  setAuthCookie(res, ADMIN_COOKIE_NAME, token, Math.floor(ADMIN_SESSION_TTL_MS / 1000));
  res.json({ ok: true, authenticated: true });
});

app.post('/api/admin/logout', (req: RequestWithRaw, res) => {
  const { token } = extractSessionFromRequest(req, 'admin');
  if (token) {
    const parsed = verifySessionToken(token, 'admin');
    if (parsed?.jti) revokedSessionIds.add(parsed.jti);
  }
  clearAuthCookie(res, ADMIN_COOKIE_NAME);
  res.json({ ok: true });
});

app.get('/api/admin/payments', requireAdmin, (req, res) => {
  const orders = Array.from(ordersById.values())
    .map(expireOrderIfNeeded)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const verifiedOrders = orders.filter((o) => o.status === 'VERIFIED');
  const pendingOrders = orders.filter((o) => o.status === 'PENDING_VERIFICATION');
  const totalRevenue = verifiedOrders.reduce((sum, o) => sum + o.lockedAmount, 0);
  const activeUpi = upiAccounts.find((a) => a.active)?.upiId ?? UPI_PRIMARY_ID;

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000');
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https');
  const webhookUrl = `${proto}://${host}/api/upi/webhook`;

  res.json({
    stats: {
      totalRevenue,
      pendingCount: pendingOrders.length,
      verifiedCount: verifiedOrders.length,
      activeUpiId: activeUpi,
    },
    orders,
    upiAccounts,
    webhookUrl,
    webhookSecretConfigured: Boolean(process.env.UPI_WEBHOOK_SECRET?.trim()),
  });
});

app.post('/api/admin/webhook-secret', requireAdmin, (_req, res) => {
  res.json({
    secret: UPI_WEBHOOK_SECRET,
    headerName: 'X-QubitLab-Signature',
  });
});

app.post('/api/admin/payments/:orderId/action', requireAdmin, (req, res) => {
  const parsed = adminOrderActionSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid action.' });
    return;
  }

  const order = ordersById.get(String(req.params.orderId || '').trim());
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (parsed.data.action === 'approve') {
    order.status = 'VERIFIED';
    order.updatedAt = new Date().toISOString();
    const owned = purchasesByUserId.get(order.userId) ?? new Set<string>();
    owned.add(order.productId);
    purchasesByUserId.set(order.userId, owned);
    logServerEvent('info', 'admin.order_approved', { orderId: order.orderId });
  } else {
    order.status = 'REJECTED';
    order.updatedAt = new Date().toISOString();
    logServerEvent('info', 'admin.order_rejected', { orderId: order.orderId });
  }

  res.json({ ok: true, order });
});

app.post('/api/admin/upi-accounts/toggle', requireAdmin, (req, res) => {
  const parsed = upiAccountToggleSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid account toggle payload.' });
    return;
  }
  const target = upiAccounts.find((a) => a.id === parsed.data.id);
  if (!target) {
    res.status(404).json({ error: 'UPI account not found.' });
    return;
  }
  const activeCount = upiAccounts.filter((a) => a.active).length;
  if (!parsed.data.active && target.active && activeCount <= 1) {
    res.status(400).json({ error: 'Keep at least one active UPI ID enabled.' });
    return;
  }
  target.active = parsed.data.active;
  res.json({ ok: true, upiAccounts });
});

app.post('/api/admin/upi-accounts/add', requireAdmin, (req, res) => {
  const parsed = upiAccountAddSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid UPI ID.' });
    return;
  }
  if (upiAccounts.some((a) => a.upiId.toLowerCase() === parsed.data.upiId.toLowerCase())) {
    res.status(409).json({ error: 'This UPI ID is already added.' });
    return;
  }
  upiAccounts.push({
    id: `upi-${crypto.randomUUID().slice(0, 8)}`,
    upiId: parsed.data.upiId,
    label: stripControlChars(parsed.data.label, false).trim(),
    active: true,
  });
  res.status(201).json({ ok: true, upiAccounts });
});

// =========================================================================
// VALIDATED SUPPORT SUBMISSION
// =========================================================================
app.post('/api/support', supportRateLimit, (req: RequestWithRaw, res) => {
  const parsed = supportPayloadSchema.safeParse({
    subject:
      typeof req.body?.subject === 'string'
        ? stripControlChars(req.body.subject, false).trim()
        : '',
    message:
      typeof req.body?.message === 'string'
        ? stripControlChars(req.body.message, true).trim()
        : '',
  });
  if (!parsed.success) {
    res.status(400).json({
      error:
        parsed.error.issues[0]?.message ||
        'Please enter a brief subject (3+ chars) and message (10+ chars).',
    });
    return;
  }

  const { token } = extractSessionFromRequest(req, 'student');
  const session = token ? verifySessionToken(token, 'student') : null;

  supportTickets.push({
    id: crypto.randomUUID(),
    subject: parsed.data.subject,
    message: parsed.data.message,
    userId: session?.sub ?? null,
    createdAt: new Date().toISOString(),
  });
  if (supportTickets.length > 500) supportTickets.shift();
  logServerEvent('info', 'support.created', { hasUser: Boolean(session) });
  res.status(201).json({ ok: true });
});

// =========================================================================
// QUBIT-AI SSE STREAMING ENDPOINT (/api/ai-doubt + /api/chat)
// =========================================================================
async function handleAiDoubt(req: Request, res: Response): Promise<void> {
  try {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      res.status(503).json({
        error: 'Live AI is unavailable right now. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const parsed = aiPromptPayloadSchema.safeParse({
      message:
        typeof req.body?.message === 'string'
          ? stripControlChars(req.body.message, true).trim()
          : '',
      mode: req.body?.mode,
      depth: req.body?.depth,
      languageFocus: req.body?.languageFocus,
      history: req.body?.history,
    });

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please enter a study or coding question.',
      });
      return;
    }

    const { message: trimmed, mode, depth, languageFocus, history } = parsed.data;
    const langInstruction =
      mode === 'hinglish'
        ? 'Reply in clean, friendly Hinglish (natural Roman Hindi mixed with accurate English technical/academic terms) suitable for Indian school, college students, and developers.'
        : 'Reply in crisp, clear, professional English suitable for Indian school, college students, and developers.';
    const depthInstruction =
      depth === 'concise'
        ? 'Keep the explanation brief and punchy with the key formula, steps, or minimal code snippet.'
        : depth === 'interview'
        ? 'Structure the answer like a senior mentor & exam topper: intuition, exact formula/approach, complexity or exam tips, edge cases, and optimal solution.'
        : 'Give a clear step-by-step explanation using a simple analogy, worked steps or code block, and a concise exam takeaway.';
    const focusInstruction =
      languageFocus !== 'auto'
        ? `When the question involves programming, prefer code examples in ${languageFocus}.`
        : 'When the question involves programming, choose the most natural language.';

    const systemInstruction = [
      'You are QubitAI, an All-Subject Smart Tutor and Senior Cybersecurity & Coding Mentor inside QubitLab.',
      'Help Indian school students, college students, and developers across Maths, Science, Humanities, Coding, Full-Stack, and Defensive Cybersecurity.',
      'Keep cybersecurity strictly conceptual, defensive, and educational for authorized labs only.',
      langInstruction,
      depthInstruction,
      focusInstruction,
      'Format formulas, equations, worked steps, and code inside fenced triple-backtick blocks.',
    ].join(' ');

    const recentHistory = history.slice(-4).map((t) => ({
      role: t.role,
      text: stripControlChars(t.text, true).trim().slice(0, 450),
    }));

    const promptInput =
      recentHistory.length > 0
        ? [
            'Recent context:',
            ...recentHistory.map((t) => `${t.role === 'user' ? 'Student' : 'QubitAI'}: ${t.text}`),
            '',
            `New question: ${trimmed}`,
          ].join('\n')
        : trimmed;

    const wantsStream = req.headers.accept?.includes('text/event-stream');
    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let closed = false;
      req.on('close', () => {
        closed = true;
      });

      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      });

      let emittedAny = false;
      for await (const event of stream) {
        if (closed) break;
        if (
          event.event_type === 'step.delta' &&
          event.delta?.type === 'text' &&
          event.delta.text
        ) {
          emittedAny = true;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!closed) {
        if (!emittedAny) {
          res.write(
            `data: ${JSON.stringify({
              error: 'QubitAI returned an empty response. Please try again.',
            })}\n\n`
          );
        }
        res.write('data: [DONE]\n\n');
        res.end();
      }
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'QubitAI returned an empty response. Please try rephrasing your question.',
      });
      return;
    }
    res.json({ reply });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const rawMessage = typeof errorObj?.message === 'string' ? errorObj.message : '';
    let friendlyError = 'Unable to reach live AI right now. Please try again shortly.';
    if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID')) {
      friendlyError = 'API key could not be validated. Please check GEMINI_API_KEY in Settings > Secrets.';
    } else if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      friendlyError = 'Rate limit reached on the AI key. Please wait a moment and try again.';
    }
    logServerEvent('warn', 'ai.error', { status });
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: friendlyError })}\n\n`);
      res.end();
      return;
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: friendlyError });
  }
}

app.post('/api/ai-doubt', aiRateLimit, handleAiDoubt);
app.post('/api/chat', aiRateLimit, handleAiDoubt);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    err &&
    typeof err === 'object' &&
    'type' in err &&
    (err as { type: string }).type === 'entity.parse.failed'
  ) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  logServerEvent('error', 'server.unhandled');
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        dotfiles: 'ignore',
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    logServerEvent('info', 'server.ready', { port: PORT });
  });
}

startServer().catch(() => {
  logServerEvent('error', 'server.start_failed');
  process.exit(1);
});
