import { z } from 'zod';

/**
 * Shared server-authoritative referral discounts.
 * Always compute final payable totals via calculateDiscountedTotal on the server.
 */
export const REFERRAL_DISCOUNTS: Readonly<Record<string, number>> = {
  QUBIT15: 15,
  QUBIT10: 10,
};

export const VALID_PAYMENT_METHODS = ['phonepe', 'paytm', 'gpay', 'upi'] as const;
export type PaymentMethodId = (typeof VALID_PAYMENT_METHODS)[number];

export const UTR_REGEX = /^\d{12}$/;
export const OTP_REGEX = /^\d{6}$/;
export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;
export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;

export interface PriceBreakdown {
  basePrice: number;
  code: string;
  recognized: boolean;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
}

export function normalizeReferralCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
}

/**
 * Pure discount calculation shared between checkout UI, server verification, and unit tests.
 */
export function calculateDiscountedTotal(
  basePrice: number,
  rawCode = ''
): PriceBreakdown {
  const safeBase = Number.isFinite(basePrice) && basePrice > 0 ? Math.round(basePrice) : 0;
  const code = normalizeReferralCode(rawCode);
  const discountPercent = code ? (REFERRAL_DISCOUNTS[code] ?? 0) : 0;
  const discountAmount = Math.round((safeBase * discountPercent) / 100);
  const finalPrice = Math.max(0, safeBase - discountAmount);

  return {
    basePrice: safeBase,
    code,
    recognized: discountPercent > 0,
    discountPercent,
    discountAmount,
    finalPrice,
  };
}

export interface DetectedContact {
  type: 'email' | 'phone' | 'invalid';
  normalized: string;
  display: string;
}

/**
 * Auto-detects whether a single smart input holds an email address or an Indian 10-digit mobile number.
 */
export function detectContactType(raw: string): DetectedContact {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { type: 'invalid', normalized: '', display: '' };
  }

  // Check email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (emailRegex.test(trimmed) && trimmed.length <= 120) {
    const normalized = trimmed.toLowerCase();
    return { type: 'email', normalized, display: normalized };
  }

  // Check Indian 10-digit mobile number (allows optional +91, 91, spaces, hyphens)
  const digitsOnly = trimmed.replace(/[\s()-]/g, '');
  let indianDigits = '';
  if (/^\+91[6-9]\d{9}$/.test(digitsOnly)) {
    indianDigits = digitsOnly.slice(3);
  } else if (/^91[6-9]\d{9}$/.test(digitsOnly)) {
    indianDigits = digitsOnly.slice(2);
  } else if (/^0[6-9]\d{9}$/.test(digitsOnly)) {
    indianDigits = digitsOnly.slice(1);
  } else if (/^[6-9]\d{9}$/.test(digitsOnly)) {
    indianDigits = digitsOnly;
  }

  if (indianDigits) {
    return {
      type: 'phone',
      normalized: `+91${indianDigits}`,
      display: `+91 ${indianDigits.slice(0, 5)} ${indianDigits.slice(5)}`,
    };
  }

  return { type: 'invalid', normalized: '', display: '' };
}

/**
 * Builds the exact NPCI-standard UPI deep link for order-locked payments.
 */
export function buildUpiDeepLink(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderId: string;
}): string {
  const safeAmount = Math.max(0, Math.round(params.amount * 100) / 100);
  const pa = encodeURIComponent(params.upiId);
  const pn = encodeURIComponent(params.payeeName);
  const tn = encodeURIComponent(`QubitLab_Order_${params.orderId}`);
  const tr = encodeURIComponent(params.orderId);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${safeAmount}&cu=INR&tn=${tn}&tr=${tr}`;
}

/**
 * Generates a unique human-readable Order ID like QL-2027-8492A.
 */
export function formatOrderId(randomSuffix: string): string {
  const clean = randomSuffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).padEnd(5, '0');
  return `QL-2027-${clean}`;
}

// =========================================================================
// SHARED ZOD VALIDATION SCHEMAS (CLIENT + SERVER)
// =========================================================================
export const identifierSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9@._-]{3,80}$/, 'Use 3–80 letters, numbers, or @ . _ - characters.');

export const usernameSchema = z
  .string()
  .trim()
  .transform((v) => v.toLowerCase().replace(/^@+/, ''))
  .refine(
    (v) => USERNAME_REGEX.test(v),
    'Username must be 3–24 lowercase letters, numbers, or underscores.'
  );

export const webShownNameSchema = z
  .string()
  .trim()
  .min(2, 'Display name must be at least 2 characters.')
  .max(40, 'Display name must be 40 characters or fewer.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be 128 characters or fewer.');

export const sendOtpSchema = z.object({
  mode: z.enum(['login', 'signup']),
  contact: z.string().trim().min(5, 'Enter a valid email or 10-digit Indian mobile number.').max(120),
  username: z.string().trim().max(32).optional().default(''),
  webShownName: z.string().trim().max(40).optional().default(''),
  secondaryEmail: z.string().trim().max(120).optional().default(''),
  password: z.string().max(128).optional().default(''),
  captchaChallengeId: z.string().trim().min(1).max(300),
  captchaAnswer: z.string().trim().min(1, 'Please solve the math verification check.').max(1200),
});

export const passwordLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your username, email, or mobile number.').max(120),
  password: z.string().min(1, 'Enter your password.').max(128),
  captchaChallengeId: z.string().trim().min(1).max(300),
  captchaAnswer: z.string().trim().min(1, 'Please solve the math verification check.').max(1200),
});

export const setPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(8, 'Please re-enter your password.').max(128),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const verifyOtpSchema = z.object({
  challengeId: z.string().trim().min(1).max(120),
  otp: z.string().trim().regex(OTP_REGEX, 'Enter the exact 6-digit OTP code.'),
});

export const createOrderSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  referralCode: z.string().max(40).optional().default(''),
  method: z.enum(VALID_PAYMENT_METHODS).optional().default('upi'),
  idempotencyKey: z.string().trim().max(180).optional().default(''),
});

export const submitUtrSchema = z.object({
  orderId: z.string().trim().min(6).max(40),
  utr: z
    .string()
    .trim()
    .regex(UTR_REGEX, 'Enter a valid 12-digit numeric UPI UTR / Reference number.'),
  method: z.enum(VALID_PAYMENT_METHODS).optional(),
});

export const checkoutPayloadSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  method: z.enum(VALID_PAYMENT_METHODS).optional().default('upi'),
  referralCode: z.string().max(40).optional().default(''),
});

export const adminPasswordSchema = z.object({
  passcode: z.string().min(6, 'Passcode must be at least 6 characters.').max(128),
});

export const adminOrderActionSchema = z.object({
  action: z.enum(['approve', 'reject']),
});

export const upiAccountToggleSchema = z.object({
  id: z.string().trim().min(1).max(80),
  active: z.boolean(),
});

export const upiAccountAddSchema = z.object({
  upiId: z.string().trim().regex(UPI_ID_REGEX, 'Enter a valid UPI ID (e.g. name@ibl).'),
  label: z.string().trim().min(2, 'Enter a short label.').max(40),
});

export const supportPayloadSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, 'Please enter a subject (at least 3 characters).')
    .max(140, 'Subject must be 140 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please enter a message (at least 10 characters).')
    .max(2000, 'Message must be 2,000 characters or fewer.'),
});

export const aiPromptPayloadSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a study or coding question.').max(2000),
  mode: z.enum(['hinglish', 'english']).optional().default('hinglish'),
  depth: z.enum(['concise', 'step-by-step', 'interview']).optional().default('step-by-step'),
  languageFocus: z
    .enum(['auto', 'Python', 'JavaScript', 'TypeScript', 'C++', 'SQL'])
    .optional()
    .default('auto'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

export function isProductUnlocked(productId: string, ownedIds: readonly string[]): boolean {
  return Boolean(productId) && ownedIds.includes(productId);
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3;
  label: 'Weak' | 'Good' | 'Strong';
  percent: number;
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!password) {
    return {
      score: 0,
      label: 'Weak',
      percent: 0,
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
    };
  }

  let points = 0;
  if (hasMinLength) points += 1;
  if (password.length >= 11) points += 1;
  if (hasUpper && hasLower) points += 1;
  if (hasNumber) points += 1;
  if (hasSymbol) points += 1;

  if (!hasMinLength || points <= 2) {
    return {
      score: 1,
      label: 'Weak',
      percent: 33,
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
    };
  }
  if (points <= 4) {
    return {
      score: 2,
      label: 'Good',
      percent: 66,
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
    };
  }
  return {
    score: 3,
    label: 'Strong',
    percent: 100,
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
  };
}

/**
 * Generates a cryptographically random strong password containing uppercase,
 * lowercase, numbers, and symbols (default 12 characters).
 */
export function generateStrongPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?_+-=';
  const all = upper + lower + digits + symbols;
  const targetLen = Math.max(12, length);

  const randomIndex = (max: number): number => {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] % max;
  };

  const chars = [
    upper[randomIndex(upper.length)],
    lower[randomIndex(lower.length)],
    digits[randomIndex(digits.length)],
    symbols[randomIndex(symbols.length)],
  ];

  while (chars.length < targetLen) {
    chars.push(all[randomIndex(all.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

