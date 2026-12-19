import { describe, expect, it } from 'vitest';
import { solveMathQuery } from '../utils/mathSolver';
import { searchQubitLab } from '../utils/smartSearch';
import {
  buildUpiDeepLink,
  calculateDiscountedTotal,
  createOrderSchema,
  detectContactType,
  evaluatePasswordStrength,
  generateStrongPassword,
  isProductUnlocked,
  passwordSchema,
  setPasswordSchema,
  submitUtrSchema,
  supportPayloadSchema,
  usernameSchema,
  UTR_REGEX,
} from '../utils/pricing';

describe('0ms Offline Math Solver (solveMathQuery)', () => {
  it('solves basic arithmetic accurately', () => {
    expect(solveMathQuery('4 + 7', 'english')?.rawResult).toBe('11');
    expect(solveMathQuery('(25 * 4) / 2', 'english')?.rawResult).toBe('50');
  });

  it('solves sqrt, powers, and percentages', () => {
    expect(solveMathQuery('sqrt(144)', 'english')?.rawResult).toBe('12');
    expect(solveMathQuery('2^8', 'english')?.rawResult).toBe('256');
    expect(solveMathQuery('20% of 500', 'english')?.rawResult).toBe('100');
  });

  it('solves linear and quadratic equations', () => {
    const linear = solveMathQuery('2x + 4 = 10', 'english');
    expect(linear?.rawResult).toContain('3');

    const quad = solveMathQuery('x^2 - 5x + 6 = 0', 'english');
    expect(quad?.rawResult).toContain('3');
    expect(quad?.rawResult).toContain('2');
  });

  it('returns null for non-math or unsafe code injection strings', () => {
    expect(solveMathQuery('explain OSI model', 'english')).toBeNull();
    expect(solveMathQuery('alert(1)', 'english')).toBeNull();
    expect(solveMathQuery('process.exit(1)', 'english')).toBeNull();
  });
});

describe('Direct UPI Gateway & Referral Pricing', () => {
  it('applies QUBIT15 (15%) correctly with case/whitespace normalization', () => {
    const res = calculateDiscountedTotal(1000, '  qubit15  ');
    expect(res.recognized).toBe(true);
    expect(res.code).toBe('QUBIT15');
    expect(res.discountPercent).toBe(15);
    expect(res.discountAmount).toBe(150);
    expect(res.finalPrice).toBe(850);
  });

  it('applies QUBIT10 (10%) and rejects unknown codes safely', () => {
    expect(calculateDiscountedTotal(999, 'QUBIT10').finalPrice).toBe(899);
    const unknown = calculateDiscountedTotal(499, 'FAKE99');
    expect(unknown.recognized).toBe(false);
    expect(unknown.finalPrice).toBe(499);
    expect(calculateDiscountedTotal(-500, 'QUBIT15').finalPrice).toBe(0);
  });

  it('builds exact NPCI-compliant order-locked UPI deep links', () => {
    const uri = buildUpiDeepLink({
      upiId: '9279225020@ibl',
      payeeName: 'Archana Kumari',
      amount: 849,
      orderId: 'QL-2027-8492A',
    });
    expect(uri).toBe(
      'upi://pay?pa=9279225020%40ibl&pn=Archana%20Kumari&am=849&cu=INR&tn=QubitLab_Order_QL-2027-8492A&tr=QL-2027-8492A'
    );
  });

  it('strictly validates 12-digit numeric UTR and order creation schemas', () => {
    expect(UTR_REGEX.test('435612987012')).toBe(true);
    expect(UTR_REGEX.test('43561298701')).toBe(false);
    expect(UTR_REGEX.test('4356129870AB')).toBe(false);

    expect(
      submitUtrSchema.safeParse({ orderId: 'QL-2027-8492A', utr: '435612987012' }).success
    ).toBe(true);
    expect(
      submitUtrSchema.safeParse({ orderId: 'QL-2027-8492A', utr: '123' }).success
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        productId: 'dsa-pack-1',
        method: 'phonepe',
        referralCode: 'QUBIT15',
      }).success
    ).toBe(true);
  });

  it('checks product ownership unlock state properly', () => {
    expect(isProductUnlocked('dsa-1', ['dsa-1', 'sql-1'])).toBe(true);
    expect(isProductUnlocked('cyber-1', ['dsa-1', 'sql-1'])).toBe(false);
    expect(isProductUnlocked('', ['dsa-1'])).toBe(false);
  });
});

describe('Unified Smart Contact Detection & Form Validation', () => {
  it('auto-detects valid emails and Indian 10-digit mobile numbers', () => {
    expect(detectContactType('Ravi@College.in')).toEqual({
      type: 'email',
      normalized: 'ravi@college.in',
      display: 'ravi@college.in',
    });
    expect(detectContactType('98765 43210')).toEqual({
      type: 'phone',
      normalized: '+919876543210',
      display: '+91 98765 43210',
    });
    expect(detectContactType('+919876543210').type).toBe('phone');
    expect(detectContactType('12345').type).toBe('invalid');
  });

  it('validates usernames and support tickets strictly', () => {
    expect(usernameSchema.safeParse('@Ravi_Dev').success).toBe(true);
    expect(usernameSchema.safeParse('a').success).toBe(false);

    expect(
      supportPayloadSchema.safeParse({
        subject: 'Hi',
        message: 'Too short',
      }).success
    ).toBe(false);
    expect(
      supportPayloadSchema.safeParse({
        subject: 'UPI Verification',
        message: 'My 12-digit UTR was submitted 5 minutes ago.',
      }).success
    ).toBe(true);
  });
});

describe('Password Strength, Suggestion & Confirmation', () => {
  it('scores weak, good, and strong passwords accurately', () => {
    expect(evaluatePasswordStrength('abc').label).toBe('Weak');
    expect(evaluatePasswordStrength('abcdef12').label).toBe('Weak');
    expect(evaluatePasswordStrength('Abcdef12').label).toBe('Good');
    expect(evaluatePasswordStrength('Qb!8xP#2vK9m').label).toBe('Strong');
  });

  it('generates strong 12+ character CSPRNG passwords with all classes', () => {
    const pw = generateStrongPassword(12);
    expect(pw.length).toBeGreaterThanOrEqual(12);
    expect(/[A-Z]/.test(pw)).toBe(true);
    expect(/[a-z]/.test(pw)).toBe(true);
    expect(/[0-9]/.test(pw)).toBe(true);
    expect(/[^A-Za-z0-9]/.test(pw)).toBe(true);
    expect(evaluatePasswordStrength(pw).label).toBe('Strong');
  });

  it('validates minimum password length and matching confirmation', () => {
    expect(passwordSchema.safeParse('short').success).toBe(false);
    expect(passwordSchema.safeParse('Strong!9Pass').success).toBe(true);
    expect(
      setPasswordSchema.safeParse({
        password: 'Strong!9Pass',
        confirmPassword: 'Different!9Pass',
      }).success
    ).toBe(false);
    expect(
      setPasswordSchema.safeParse({
        password: 'Strong!9Pass',
        confirmPassword: 'Strong!9Pass',
      }).success
    ).toBe(true);
  });
});

describe('Smart Fuzzy Search Engine (searchQubitLab)', () => {
  it('tolerates common typos like pyhton, cybrsec, recat, and matsh', () => {
    const py = searchQubitLab('pyhton');
    expect(py.entries.length).toBeGreaterThan(0);
    expect(py.entries.some((e) => e.item.title.toLowerCase().includes('python'))).toBe(true);

    const cyb = searchQubitLab('cybrsec');
    expect(cyb.entries.length).toBeGreaterThan(0);
    expect(cyb.entries.some((e) => e.item.title.toLowerCase().includes('cyber'))).toBe(true);

    const rec = searchQubitLab('recat');
    expect(rec.entries.length).toBeGreaterThan(0);
    expect(rec.entries.some((e) => e.item.title.toLowerCase().includes('react'))).toBe(true);

    const mth = searchQubitLab('matsh');
    expect(mth.entries.length).toBeGreaterThan(0);
    expect(mth.entries.some((e) => e.item.title.toLowerCase().includes('math'))).toBe(true);
  });

  it('filters results strictly by Free and Under ₹999 chips', () => {
    const freeResults = searchQubitLab('', 'free');
    expect(freeResults.entries.length).toBeGreaterThan(0);
    expect(freeResults.entries.every((e) => e.item.isFree)).toBe(true);

    const under = searchQubitLab('vault', 'under-999');
    expect(under.entries.length).toBeGreaterThan(0);
    expect(under.entries.every((e) => !e.item.isFree && e.item.price < 1000)).toBe(true);
  });

  it('returns zero entries cleanly for nonsense queries', () => {
    const res = searchQubitLab('zzzzqqqxxx999');
    expect(res.entries.length).toBe(0);
  });
});


