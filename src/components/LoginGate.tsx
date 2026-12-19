import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import { CaptchaWidget } from './CaptchaWidget';
import { sendOtpCode, verifyOtpCode } from '../utils/auth';
import { detectContactType, USERNAME_REGEX } from '../utils/pricing';
import type { AppRoute, UserProfile } from '../types/store';

interface LoginGateProps {
  onAuthenticated: (user: UserProfile, purchasedIds: string[], isSignup: boolean) => void;
  onNavigate?: (route: AppRoute) => void;
}

type AuthStep = 'form' | 'otp';

export function LoginGate({ onAuthenticated, onNavigate }: LoginGateProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [step, setStep] = useState<AuthStep>('form');

  // Form fields
  const [username, setUsername] = useState('');
  const [webShownName, setWebShownName] = useState('');
  const [contact, setContact] = useState('');
  const [secondaryEmail, setSecondaryEmail] = useState('');

  // Explicit unchecked-by-default consent checkboxes
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  // Captcha state
  const [captchaState, setCaptchaState] = useState({
    verified: false,
    challengeId: '',
    answer: '',
  });
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  // OTP state
  const [challengeId, setChallengeId] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [deliveryChannel, setDeliveryChannel] = useState<'email' | 'phone'>('email');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSec, setResendSec] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const detected = detectContactType(contact);
  const cleanUsername = username.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
  const usernameValid = USERNAME_REGEX.test(cleanUsername);

  // Live 30s resend countdown
  useEffect(() => {
    if (step !== 'otp' || resendSec <= 0) return;
    const t = window.setInterval(() => {
      setResendSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step, resendSec]);

  useEffect(() => {
    if (step === 'otp') {
      window.setTimeout(() => otpRefs.current[0]?.focus(), 140);
    }
  }, [step]);

  const handleCaptchaChange = useCallback(
    (next: { verified: boolean; challengeId: string; answer: string }) => {
      setCaptchaState(next);
    },
    []
  );

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    setError(null);

    if (mode === 'signup') {
      if (!usernameValid) {
        triggerError('Username must be 3–24 lowercase letters, numbers, or underscores.');
        return;
      }
      if (webShownName.trim().length < 2) {
        triggerError('Enter your Web Shown Name (at least 2 characters).');
        return;
      }
    }

    if (detected.type === 'invalid') {
      triggerError('Enter a valid Email address or 10-digit Indian mobile number.');
      return;
    }

    if (!captchaState.verified) {
      triggerError('Please complete the human verification check before continuing.');
      return;
    }

    if (!policyAccepted) {
      triggerError('Please agree to the Terms of Service & Privacy Policy to continue.');
      return;
    }

    if (mode === 'signup' && !ageConfirmed) {
      triggerError('Please confirm you are 18+ or have parent/guardian consent to sign up.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await sendOtpCode({
        mode,
        contact: contact.trim(),
        username: cleanUsername,
        webShownName: webShownName.trim(),
        secondaryEmail:
          detected.type === 'phone' && secondaryEmail.trim()
            ? secondaryEmail.trim()
            : undefined,
        captchaChallengeId: captchaState.challengeId,
        captchaAnswer: captchaState.answer,
      });

      if (!res.ok || !res.challengeId) {
        triggerError(res.error || 'Could not send 6-digit OTP.');
        if (res.error?.toLowerCase().includes('captcha')) {
          setCaptchaResetKey((k) => k + 1);
        }
        return;
      }

      setChallengeId(res.challengeId);
      setMaskedTarget(res.maskedTarget || detected.display);
      setDeliveryChannel(res.channel || (detected.type === 'phone' ? 'phone' : 'email'));
      setPreviewOtp(res.previewOtp || null);
      setDigits(['', '', '', '', '', '']);
      setResendSec(30);
      setStep('otp');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? digits.join('');
    if (code.length !== 6) {
      triggerError('Enter all 6 digits of your verification code.');
      return;
    }
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await verifyOtpCode(challengeId, code);
      if (!res.ok || !res.user) {
        triggerError(res.error || 'Invalid or expired OTP.');
        return;
      }
      onAuthenticated(res.user, res.purchasedIds ?? [], Boolean(res.isSignup));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (onlyDigits.length > 1) {
      // Handle full 6-digit paste directly inside an input box
      const chars = onlyDigits.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setDigits(next);
      const focusIdx = Math.min(5, chars.length - 1);
      otpRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        handleVerifyOtp(next.join(''));
      }
      return;
    }

    const next = [...digits];
    next[idx] = onlyDigits;
    setDigits(next);
    if (error) setError(null);
    if (idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    } else if (next.every((d) => d.length === 1)) {
      handleVerifyOtp(next.join(''));
    }
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((c, i) => {
      next[i] = c;
    });
    setDigits(next);
    otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
    if (pasted.length === 6) {
      handleVerifyOtp(next.join(''));
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-6 px-1">
      <motion.div
        key={shakeKey}
        initial={shakeKey > 0 ? { x: -6 } : { opacity: 0, y: 12 }}
        animate={shakeKey > 0 ? { x: [0, -6, 6, -3, 3, 0] } : { opacity: 1, y: 0 }}
        transition={
          shakeKey > 0
            ? { duration: 0.28, ease: 'easeOut' }
            : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
        }
        className="w-full max-w-[440px] rounded-2xl p-6 sm:p-8 ql-card-static"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-4">
            <QubitLogo size="lg" showWordmark={false} />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            {step === 'otp' ? (
              <>
                Verify <span className="ql-editorial-italic">6-digit OTP</span>
              </>
            ) : mode === 'login' ? (
              <>
                Welcome back to <span className="ql-editorial-italic">QubitLab</span>
              </>
            ) : (
              <>
                Create your <span className="ql-editorial-italic">QubitLab ID</span>
              </>
            )}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {step === 'otp'
              ? `Code sent to ${maskedTarget} · Valid for 5 minutes.`
              : 'Passwordless 6-digit OTP via Email or Indian Mobile (+91).'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'form' ? (
            <motion.div
              key="auth-form-step"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 p-1 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08]">
                {(['signup', 'login'] as const).map((tab) => {
                  const active = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setMode(tab);
                        setError(null);
                      }}
                      className={`relative py-2 rounded-full text-xs transition-colors cursor-pointer ${
                        active
                          ? 'text-[#09090B] font-bold'
                          : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white font-medium'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#A3E635]"
                        />
                      )}
                      <span className="relative z-10">
                        {tab === 'login' ? 'Sign In' : 'Sign Up'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSendOtp} className="space-y-3.5">
                {/* Username & Web Shown Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ql-username"
                      className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
                    >
                      Username {mode === 'login' && <span className="text-[#71717A]">(auto-fetched)</span>}
                    </label>
                    <div className="relative">
                      <AtSign strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" />
                      <input
                        id="ql-username"
                        type="text"
                        maxLength={24}
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                          if (error) setError(null);
                        }}
                        placeholder="ravi_dev"
                        className="w-full h-11 pl-8 pr-3 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] font-mono text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ql-display-name"
                      className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
                    >
                      Web Shown Name
                    </label>
                    <div className="relative">
                      <UserIcon strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" />
                      <input
                        id="ql-display-name"
                        type="text"
                        maxLength={40}
                        value={webShownName}
                        onChange={(e) => {
                          setWebShownName(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Ravi Sharma"
                        className="w-full h-11 pl-8 pr-3 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Unified Smart Email / Mobile Number Input */}
                <div>
                  <label
                    htmlFor="ql-contact"
                    className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
                  >
                    Email or Mobile Number
                  </label>
                  <div className="relative">
                    {detected.type === 'phone' ? (
                      <Smartphone strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                    ) : (
                      <Mail strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
                    )}
                    <input
                      id="ql-contact"
                      type="text"
                      autoComplete="username"
                      maxLength={120}
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        if (error) setError(null);
                      }}
                      aria-invalid={Boolean(error && detected.type === 'invalid')}
                      placeholder="you@example.com or +91 98765 43210"
                      className="w-full h-11 pl-10 pr-24 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                    />
                    {detected.type !== 'invalid' && (
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 text-[10px] font-mono font-bold text-[#3F6212] dark:text-[#A3E635]">
                        {detected.type === 'phone' ? 'SMS • +91' : 'Email'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Optional Secondary Email when registering by Mobile Number */}
                {mode === 'signup' && detected.type === 'phone' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="overflow-hidden"
                  >
                    <label
                      htmlFor="ql-secondary-email"
                      className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
                    >
                      Backup Email <span className="text-[#71717A]">(optional, for receipts)</span>
                    </label>
                    <input
                      id="ql-secondary-email"
                      type="email"
                      maxLength={120}
                      value={secondaryEmail}
                      onChange={(e) => setSecondaryEmail(e.target.value)}
                      placeholder="ravi@college.in"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]"
                    />
                  </motion.div>
                )}

                {/* Captcha Verification */}
                <CaptchaWidget
                  onVerifiedChange={handleCaptchaChange}
                  resetSignal={captchaResetKey}
                />

                {/* Explicit Unchecked-by-Default Consents */}
                <div className="space-y-2.5 pt-1 text-xs text-[#52525B] dark:text-[#D4D4D8]">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policyAccepted}
                      onChange={(e) => {
                        setPolicyAccepted(e.target.checked);
                        if (error) setError(null);
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-[#71717A] accent-[#A3E635] ql-focus shrink-0"
                    />
                    <span className="leading-snug">
                      I agree to the{' '}
                      <a
                        href="#/terms"
                        onClick={(e) => {
                          if (onNavigate) {
                            e.preventDefault();
                            onNavigate({ page: 'terms' });
                          }
                        }}
                        className="underline font-semibold text-[#3F6212] dark:text-[#A3E635] ql-focus rounded-sm"
                      >
                        Terms of Service
                      </a>{' '}
                      &amp;{' '}
                      <a
                        href="#/privacy"
                        onClick={(e) => {
                          if (onNavigate) {
                            e.preventDefault();
                            onNavigate({ page: 'privacy' });
                          }
                        }}
                        className="underline font-semibold text-[#3F6212] dark:text-[#A3E635] ql-focus rounded-sm"
                      >
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>

                  {mode === 'signup' && (
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ageConfirmed}
                        onChange={(e) => {
                          setAgeConfirmed(e.target.checked);
                          if (error) setError(null);
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-[#71717A] accent-[#A3E635] ql-focus shrink-0"
                      />
                      <span className="leading-snug">
                        I confirm I am 18+ or have parent/guardian consent to use QubitLab.
                      </span>
                    </label>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09090B] border border-red-500/40 text-xs text-[#09090B] dark:text-white"
                  >
                    <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !captchaState.verified ||
                    !policyAccepted ||
                    (mode === 'signup' && !ageConfirmed)
                  }
                  className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition-all ql-focus"
                >
                  {submitting ? (
                    <Loader2 strokeWidth={2.2} className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      <span>Send 6-Digit OTP</span>
                      <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="auth-otp-step"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* Trial/Preview OTP Toast when live SMS/Email keys aren't configured yet */}
              {previewOtp && (
                <div className="rounded-xl p-3 border border-[#A3E635]/50 bg-[#A3E635]/12 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#09090B] dark:text-white">
                    <ShieldCheck strokeWidth={1.8} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
                    <span>
                      Trial Mode OTP:{' '}
                      <strong className="font-mono tracking-widest text-[#3F6212] dark:text-[#A3E635]">
                        {previewOtp}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const chars = previewOtp.split('');
                      setDigits(chars);
                      handleVerifyOtp(previewOtp);
                    }}
                    className="text-[11px] font-bold underline text-[#09090B] dark:text-[#A3E635] cursor-pointer shrink-0"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              {/* 6 Individual Numeric OTP Digit Boxes */}
              <div
                className="grid grid-cols-6 gap-2 sm:gap-2.5"
                onPaste={handlePaste}
                aria-label="6-digit OTP code"
              >
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    aria-label={`OTP digit ${idx + 1}`}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    className="h-12 sm:h-14 w-full rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-center font-mono text-xl font-bold text-[#09090B] dark:text-white focus:outline-none focus:border-[#A3E635] focus:ring-2 focus:ring-[#A3E635]/30 transition-all"
                  />
                ))}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09090B] border border-red-500/40 text-xs text-[#09090B] dark:text-white"
                >
                  <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-500" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                disabled={submitting || digits.join('').length !== 6}
                onClick={() => handleVerifyOtp()}
                className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-[0.98] transition-all ql-focus"
              >
                {submitting ? (
                  <Loader2 strokeWidth={2.2} className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                    <span>Verify &amp; Continue</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs text-[#52525B] dark:text-[#A1A1AA] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setError(null);
                    setPreviewOtp(null);
                    setCaptchaResetKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-1 hover:text-[#09090B] dark:hover:text-white cursor-pointer"
                >
                  <ArrowLeft strokeWidth={1.8} className="h-3.5 w-3.5" />
                  <span>Change {deliveryChannel === 'phone' ? 'Number' : 'Email'}</span>
                </button>

                <button
                  type="button"
                  disabled={resendSec > 0 || submitting}
                  onClick={() => {
                    setStep('form');
                    setError(null);
                    setCaptchaResetKey((k) => k + 1);
                  }}
                  className="font-mono font-semibold text-[#3F6212] dark:text-[#A3E635] disabled:text-[#52525B] dark:disabled:text-[#71717A] disabled:cursor-not-allowed cursor-pointer ql-focus rounded-sm"
                >
                  {resendSec > 0 ? `Resend in ${resendSec}s` : 'Resend OTP'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
