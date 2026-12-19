import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { PRODUCTS } from './src/data/products';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral CSPRNG fallback keeps dev/preview secure without writing secrets to disk.
// Set SESSION_SECRET in production environment secrets so sessions persist across restarts.
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const NINE_DIGIT_REGEX = /^\d{9}$/;
const IDENTIFIER_REGEX = /^[a-zA-Z0-9@._-]{3,80}$/;
const VALID_PAYMENT_METHODS = new Set(['phonepe', 'paytm', 'gpay', 'upi']);
const VALID_MODES = new Set(['hinglish', 'english']);
const VALID_DEPTHS = new Set(['concise', 'step-by-step', 'interview']);
const VALID_LANG_FOCUS = new Set([
  'auto',
  'Python',
  'JavaScript',
  'TypeScript',
  'C++',
  'SQL',
]);

// Server-authoritative product catalog & referral rates (client can never tamper prices)
const PRODUCT_CATALOG = new Map(PRODUCTS.map((p) => [p.id, p]));
const REFERRAL_DISCOUNTS: Record<string, number> = {
  QUBIT15: 15,
  QUBIT10: 10,
};

// =========================================================================
// IN-MEMORY USER, PURCHASE & REVOCATION STORE (Replace with DB in prod)
// =========================================================================
interface ServerUserRecord {
  id: string;
  username: string;
  normalized: string;
  email?: string;
  role: 'student';
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface SessionPayload {
  sub: string;
  username: string;
  role: 'student';
  iat: number;
  exp: number;
  jti: string;
}

interface AuthedRequest extends Request {
  auth?: SessionPayload;
}

const usersByNormalized = new Map<string, ServerUserRecord>();
const purchasesByUserId = new Map<string, Set<string>>();
const revokedSessionIds = new Set<string>();
const supportTickets: Array<{
  id: string;
  subject: string;
  message: string;
  userId: string | null;
  createdAt: string;
}> = [];

function stripControlChars(value: string, allowNewlines = false): string {
  if (allowNewlines) {
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  }
  return value.replace(/[\u0000-\u001F\u007F]/g, '');
}

// Strong memory-hard one-way password hashing (Node built-in scrypt)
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

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(rawToken: string): SessionPayload | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.username !== 'string' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (revokedSessionIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 && token.length < 2048 ? token : null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.auth = session;
  next();
}

// =========================================================================
// RATE LIMITER (SLIDING WINDOW, ZERO EXTERNAL DEPS)
// =========================================================================
interface RateBucket {
  hits: number[];
}

function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const buckets = new Map<string, RateBucket>();

  // Periodic cleanup so memory never grows unbounded
  setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, bucket] of buckets) {
      const kept = bucket.hits.filter((ts) => ts > cutoff);
      if (kept.length === 0) buckets.delete(key);
      else bucket.hits = kept;
    }
  }, Math.min(options.windowMs, 5 * 60 * 1000)).unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${clientIp}:${req.baseUrl}${req.path}`;
    const existing = buckets.get(key) ?? { hits: [] };
    existing.hits = existing.hits.filter((ts) => ts > cutoff);

    if (existing.hits.length >= options.maxRequests) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.hits[0] + options.windowMs - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }

    existing.hits.push(now);
    buckets.set(key, existing);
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
  // Allow same-origin requests matching the active host header (Cloud Run / preview URL)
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

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Standard HTTP security headers on all responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)'
  );
  if (isProduction) {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }
  // CSP protects against XSS and restricts framing to self and trusted studio preview hosts.
  // On a standalone production domain, replace frame-ancestors with 'none' and enable X-Frame-Options: DENY.
  const cspDirectives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    isProduction
      ? "script-src 'self' 'unsafe-inline'"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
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
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Global API rate limit + tight JSON payload limit
app.use(
  '/api',
  createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 120,
    message: 'Too many requests. Please slow down and try again shortly.',
  })
);
app.use(express.json({ limit: '64kb' }));

const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
});

const aiRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 15,
  message: 'QubitAI rate limit reached. Please wait a moment before asking again.',
});

const checkoutRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 12,
  message: 'Too many checkout requests. Please wait a moment and try again.',
});

const supportRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many support messages submitted. Please try again later.',
});

// =========================================================================
// AUTHENTICATION ENDPOINTS (SERVER-SIDE scrypt + SIGNED BEARER TOKENS)
// =========================================================================
app.post('/api/auth/signup', authRateLimit, (req, res) => {
  const { identifier: rawId, password: rawPassword } = (req.body ?? {}) as {
    identifier?: unknown;
    password?: unknown;
  };

  if (typeof rawId !== 'string' || typeof rawPassword !== 'string') {
    res.status(400).json({ error: 'Invalid sign-up request.' });
    return;
  }

  const username = stripControlChars(rawId, false).trim();
  const password = stripControlChars(rawPassword, false).trim();

  if (!IDENTIFIER_REGEX.test(username)) {
    res.status(400).json({
      error: 'Use 3–80 letters, numbers, or @ . _ - characters for your username.',
    });
    return;
  }

  if (!NINE_DIGIT_REGEX.test(password)) {
    res.status(400).json({
      error: 'Access Key must be strictly 9 numeric digits.',
    });
    return;
  }

  const normalized = username.toLowerCase();
  if (usersByNormalized.has(normalized)) {
    res.status(409).json({
      error: 'This account already exists. Please sign in instead.',
    });
    return;
  }

  const { salt, hash } = hashSecret(password);
  const record: ServerUserRecord = {
    id: crypto.randomUUID(),
    username,
    normalized,
    email: username.includes('@') ? username : undefined,
    role: 'student',
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };

  usersByNormalized.set(normalized, record);
  purchasesByUserId.set(record.id, new Set());

  const now = Date.now();
  const token = signSessionToken({
    sub: record.id,
    username: record.username,
    role: record.role,
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  });

  res.status(201).json({
    token,
    user: { id: record.id, username: record.username, role: record.role },
  });
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  const { identifier: rawId, password: rawPassword } = (req.body ?? {}) as {
    identifier?: unknown;
    password?: unknown;
  };

  if (typeof rawId !== 'string' || typeof rawPassword !== 'string') {
    res.status(400).json({ error: 'Invalid sign-in request.' });
    return;
  }

  const identifier = stripControlChars(rawId, false).trim();
  const password = stripControlChars(rawPassword, false).trim();

  if (!identifier || !password) {
    res.status(400).json({
      error: 'Please enter your username and 9-digit access key.',
    });
    return;
  }

  const record = usersByNormalized.get(identifier.toLowerCase());
  if (!record || !verifySecret(password, record.passwordSalt, record.passwordHash)) {
    res.status(401).json({ error: 'Invalid username or 9-digit access key.' });
    return;
  }

  const now = Date.now();
  const token = signSessionToken({
    sub: record.id,
    username: record.username,
    role: record.role,
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  });

  res.json({
    token,
    user: { id: record.id, username: record.username, role: record.role },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const auth = req.auth!;
  res.json({
    user: { id: auth.sub, username: auth.username, role: auth.role },
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.auth?.jti) {
    revokedSessionIds.add(req.auth.jti);
  }
  res.json({ ok: true });
});

// =========================================================================
// PROTECTED PURCHASES, CHECKOUT & DOWNLOAD AUTHORIZATION (ANTI-IDOR)
// =========================================================================
app.get('/api/purchases', requireAuth, (req: AuthedRequest, res) => {
  const owned = purchasesByUserId.get(req.auth!.sub);
  res.json({ productIds: owned ? Array.from(owned) : [] });
});

app.post('/api/checkout/verify', checkoutRateLimit, requireAuth, (req: AuthedRequest, res) => {
  const { productId, method, referralCode } = (req.body ?? {}) as {
    productId?: unknown;
    method?: unknown;
    referralCode?: unknown;
  };

  if (typeof productId !== 'string' || !PRODUCT_CATALOG.has(productId)) {
    res.status(400).json({ error: 'Invalid product selected.' });
    return;
  }

  const paymentMethod =
    typeof method === 'string' && VALID_PAYMENT_METHODS.has(method)
      ? method
      : 'upi';

  const product = PRODUCT_CATALOG.get(productId)!;
  const cleanCode =
    typeof referralCode === 'string'
      ? referralCode.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20)
      : '';

  const discountPercent = REFERRAL_DISCOUNTS[cleanCode] ?? 0;
  const discountAmount = Math.round((product.price * discountPercent) / 100);
  const authoritativeTotal = Math.max(0, product.price - discountAmount);

  const userPurchases = purchasesByUserId.get(req.auth!.sub) ?? new Set<string>();
  userPurchases.add(product.id);
  purchasesByUserId.set(req.auth!.sub, userPurchases);

  res.json({
    ok: true,
    productId: product.id,
    method: paymentMethod,
    discountPercent,
    finalPrice: authoritativeTotal,
    productIds: Array.from(userPurchases),
  });
});

app.get('/api/downloads/:productId', requireAuth, (req: AuthedRequest, res) => {
  const rawId = typeof req.params.productId === 'string' ? req.params.productId : '';
  const product = PRODUCT_CATALOG.get(rawId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const owned = purchasesByUserId.get(req.auth!.sub);
  if (!owned || !owned.has(product.id)) {
    res.status(403).json({
      error: 'Please complete checkout to unlock this download.',
    });
    return;
  }

  res.json({
    authorized: true,
    productId: product.id,
    title: product.title,
  });
});

// =========================================================================
// VALIDATED SUPPORT SUBMISSION
// =========================================================================
app.post('/api/support', supportRateLimit, (req: AuthedRequest, res) => {
  const { subject: rawSubject, message: rawMessage } = (req.body ?? {}) as {
    subject?: unknown;
    message?: unknown;
  };

  if (typeof rawSubject !== 'string' || typeof rawMessage !== 'string') {
    res.status(400).json({ error: 'Please fill out both subject and message.' });
    return;
  }

  const subject = stripControlChars(rawSubject, false).trim().slice(0, 140);
  const message = stripControlChars(rawMessage, true).trim().slice(0, 2000);

  if (subject.length < 3 || message.length < 10) {
    res.status(400).json({
      error: 'Please enter a brief subject (3+ chars) and message (10+ chars).',
    });
    return;
  }

  const token = extractBearerToken(req);
  const session = token ? verifySessionToken(token) : null;

  supportTickets.push({
    id: crypto.randomUUID(),
    subject,
    message,
    userId: session?.sub ?? null,
    createdAt: new Date().toISOString(),
  });
  // Keep in-memory buffer bounded
  if (supportTickets.length > 500) supportTickets.shift();

  res.status(201).json({ ok: true });
});

// =========================================================================
// QUBIT-AI SSE STREAMING ENDPOINT (RATE-LIMITED & VALIDATED)
// =========================================================================
app.post('/api/ai-doubt', aiRateLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      res.status(503).json({
        error:
          'Live AI is unavailable right now. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const {
      message,
      mode: rawMode = 'hinglish',
      depth: rawDepth = 'step-by-step',
      languageFocus: rawFocus = 'auto',
      history = [],
    } = (req.body ?? {}) as {
      message?: unknown;
      mode?: unknown;
      depth?: unknown;
      languageFocus?: unknown;
      history?: unknown;
    };

    const mode =
      typeof rawMode === 'string' && VALID_MODES.has(rawMode)
        ? (rawMode as 'hinglish' | 'english')
        : 'hinglish';
    const depth =
      typeof rawDepth === 'string' && VALID_DEPTHS.has(rawDepth)
        ? (rawDepth as 'concise' | 'step-by-step' | 'interview')
        : 'step-by-step';
    const languageFocus =
      typeof rawFocus === 'string' && VALID_LANG_FOCUS.has(rawFocus)
        ? rawFocus
        : 'auto';

    const trimmed =
      typeof message === 'string'
        ? stripControlChars(message, true).trim().slice(0, 2000)
        : '';
    if (!trimmed) {
      res.status(400).json({ error: 'Please enter a study or coding question.' });
      return;
    }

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
      'You help Indian school students, college students, and developers across ALL subjects from Basic to Medium/Advanced level:',
      '(1) Mathematics: Arithmetic, BODMAS, Fractions, Percentages, Algebra, Linear/Quadratic Equations, Geometry, Trigonometry, Mensuration, Probability, Statistics, and Calculus basics. Always show step-by-step working and end with a bold Final Answer.',
      '(2) Science: Physics (Mechanics, Laws of Motion, Electricity, Magnetism, Optics, Light, Sound, Thermodynamics, numericals & formulas), Chemistry (Physical/Organic/Inorganic, Periodic Table, Atomic Structure, Acids/Bases/Salts, Chemical Equations), Biology (Botany, Zoology, Cell Biology, Human Anatomy, Digestive/Nervous/Circulatory/Respiratory systems, Genetics, Evolution, Ecology).',
      '(3) Academic & Humanities: History, Geography, Civics/Polity (Indian Constitution), Economics, English Grammar & Hindi-to-English Translation, and General Knowledge.',
      '(4) Coding & Full-Stack: Python, JavaScript, TypeScript, React, C++, SQL, DSA, Git, Linux, Termux, APIs, and Cloud.',
      '(5) Cybersecurity & Networking Syllabus: (A) Networking Basics, OSI vs TCP/IP, IP Addressing/Subnetting/CIDR, Protocols (TCP/UDP/DNS/ARP/DHCP/HTTP/HTTPS), Wireshark display filters, Nmap concepts, MITM/ARP/DNS spoofing defense, WPA2/WPA3 WiFi defense, Firewalls/IDS/IPS/WAF, Pivoting & SSH Tunneling concepts. (B) Ethical Hacking Core: Hat/Box/Team roles, Kali Linux & VirtualBox, Cyber Kill Chain & 5-phase methodology, Passive vs Active Recon, Google Dorking operators, WHOIS & DNS records (dig/nslookup/host), OSINT, tech detection, subdomain enumeration concepts, WAF detection, directory auditing concepts, vulnerability scanning concepts, CVE/Exploit-DB research, Reverse Shell vs Bind Shell conceptual architecture & egress defense. (C) 10-Module Curriculum including DFIR, Privacy/Tor, and defensive awareness.',
      'Strict safety rule for cybersecurity: Keep everything conceptual, defensive, and educational for authorized labs only. Never provide functional offensive exploits, weaponized payloads, credential-theft instructions, or unauthorized access steps. Always pair vulnerability concepts with defensive mitigations.',
      langInstruction,
      depthInstruction,
      focusInstruction,
      'Format formulas, equations, worked steps, and code/commands inside fenced triple-backtick blocks with a language tag when helpful (e.g. ```text, ```bash, ```python, ```sql).',
      'Never include HTML tags or unsafe scripts. Keep formatting crisp, structured, and easy to scan.',
    ].join(' ');

    const recentHistory: ChatTurnInput[] = Array.isArray(history)
      ? history
          .slice(-4)
          .filter(
            (t): t is ChatTurnInput =>
              Boolean(t) &&
              typeof t === 'object' &&
              ((t as ChatTurnInput).role === 'user' ||
                (t as ChatTurnInput).role === 'assistant') &&
              typeof (t as ChatTurnInput).text === 'string' &&
              (t as ChatTurnInput).text.trim().length > 0
          )
          .map((t) => ({
            role: t.role,
            text: stripControlChars(t.text, true).trim().slice(0, 450),
          }))
      : [];

    const promptInput =
      recentHistory.length > 0
        ? [
            'Recent context:',
            ...recentHistory.map(
              (t) => `${t.role === 'user' ? 'Student' : 'QubitAI'}: ${t.text}`
            ),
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

    // Never leak raw upstream stack traces or internal errors to clients
    let friendlyError = 'Unable to reach live AI right now. Please try again shortly.';
    if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID')) {
      friendlyError =
        'API key could not be validated. Please check GEMINI_API_KEY in Settings > Secrets.';
    } else if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      friendlyError =
        'Rate limit reached on the AI key. Please wait a moment and try again.';
    }

    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: friendlyError })}\n\n`);
      res.end();
      return;
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: friendlyError,
    });
  }
});

// Explicit JSON 404 for unknown API routes (no HTML fallback leaks)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler — strips stack traces and malformed JSON leaks
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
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
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    if (!isProduction) {
      console.log(`QubitLab dev server ready on port ${PORT}`);
    }
  });
}

startServer().catch(() => {
  console.error('Failed to start QubitLab server.');
  process.exit(1);
});
