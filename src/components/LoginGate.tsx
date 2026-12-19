import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import { OtpDigitInput, type OtpVisualStatus } from './OtpDigitInput';
import {
  directSignupWithPassword,
  loginWithPassword,
  OTP_VERIFICATION_PAUSED,
  sendOtpCode,
  verifyOtpCode,
} from '../utils/auth';
import {
  detectContactType,
  evaluatePasswordStrength,
  generateStrongPassword,
  USERNAME_REGEX,
} from '../utils/pricing';
import type { AppRoute, UserProfile } from '../types/store';

interface LoginGateProps {
  onAuthenticated: (user: UserProfile, purchasedIds: string[], isSignup: boolean) => void;
  onNavigate?: (route: AppRoute) => void;
}

type AuthStep = 'form' | 'otp';
type LoginMethod = 'password' | 'otp';

function GoogleOfficialLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3a7.22 7.22 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
      />
    </svg>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  autoComplete: string;
  showPassword: boolean;
  onToggleShow: () => void;
  rightSlot?: React.ReactNode;
  ariaInvalid?: boolean;
  maxLength?: number;
}

function PasswordInputField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  showPassword,
  onToggleShow,
  rightSlot,
  ariaInvalid,
  maxLength = 128,
}: PasswordFieldProps) {
  const isMasked = !showPassword && value.length > 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={id}
          className="text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7]"
        >
          {label}
        </label>
        {rightSlot}
      </div>
      <div className="relative">
        <Lock
          strokeWidth={1.8}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]"
          aria-hidden="true"
        />
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={ariaInvalid}
          className={`w-full h-11 pl-10 pr-11 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors ${
            isMasked
              ? 'ql-password-dots'
              : showPassword
              ? 'font-mono text-sm tracking-wide'
              : 'text-sm'
          }`}
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-white/[0.08] cursor-pointer transition-colors ql-focus"
        >
          {showPassword ? (
            <EyeOff strokeWidth={1.85} className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye strokeWidth={1.85} className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export function LoginGate({ onAuthenticated, onNavigate }: LoginGateProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password');
  const [step, setStep] = useState<AuthStep>('form');

  // Form fields
  const [username, setUsername] = useState('');
  const [webShownName, setWebShownName] = useState('');
  const [contact, setContact] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [secondaryEmail, setSecondaryEmail] = useState('');

  // Password creation & login fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [suggestedToast, setSuggestedToast] = useState(false);
  const [copiedSuggested, setCopiedSuggested] = useState(false);
  const [googleSoonToast, setGoogleSoonToast] = useState(false);

  // Explicit unchecked-by-default consent checkboxes
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  // OTP state
  const [challengeId, setChallengeId] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [deliveryChannel, setDeliveryChannel] = useState<'email' | 'phone'>('email');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSec, setResendSec] = useState(0);
  const [otpStatus, setOtpStatus] = useState<OtpVisualStatus>('idle');
  const [otpErrorKey, setOtpErrorKey] = useState(0);
  const [autofillPayload, setAutofillPayload] = useState<{ code: string; seq: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const googleToastTimerRef = useRef<number | null>(null);
  const successTimerRef = useRef<number | null>(null);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const detected = detectContactType(contact);
  const cleanUsername = username.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
  const usernameValid = USERNAME_REGEX.test(cleanUsername);
  const pwStrength = evaluatePasswordStrength(password);
  const passwordsMatch =
    password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  // Live 30s resend countdown
  useEffect(() => {
    if (step !== 'otp' || resendSec <= 0) return;
    const t = window.setInterval(() => {
      setResendSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step, resendSec]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (googleToastTimerRef.current) window.clearTimeout(googleToastTimerRef.current);
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    };
  }, []);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSwitchMode = (nextMode: 'login' | 'signup') => {
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    setMode(nextMode);
    setStep('form');
    setError(null);
    setOtpStatus('idle');
    setAutofillPayload(null);
  };

  const handleSuggestPassword = () => {
    const generated = generateStrongPassword(12);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowCreatePw(true);
    setShowConfirmPw(true);
    setCopiedSuggested(false);
    setError(null);
    setSuggestedToast(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSuggestedToast(false), 5000);
  };

  const handleCopySuggested = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopiedSuggested(true);
      window.setTimeout(() => setCopiedSuggested(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const handleGoogleComingSoonClick = () => {
    setGoogleSoonToast(true);
    if (googleToastTimerRef.current) window.clearTimeout(googleToastTimerRef.current);
    googleToastTimerRef.current = window.setTimeout(() => {
      setGoogleSoonToast(false);
    }, 4500);
  };

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (loginIdentifier.trim().length < 3) {
      triggerError('Enter your username, email address, or 10-digit mobile number.');
      return;
    }
    if (!loginPassword) {
      triggerError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginWithPassword({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
      });
      if (!res.ok || !res.user) {
        triggerError(res.error || 'Invalid login credentials.');
        return;
      }
      onAuthenticated(res.user, res.purchasedIds ?? [], false);
    } finally {
      setSubmitting(false);
    }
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
      if (password.length < 8) {
        triggerError('Create a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        triggerError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    }

    if (detected.type === 'invalid') {
      triggerError('Enter a valid Email address or 10-digit Indian mobile number.');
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
      if (OTP_VERIFICATION_PAUSED && mode === 'signup') {
        const res = await directSignupWithPassword({
          contact: contact.trim(),
          username: cleanUsername,
          webShownName: webShownName.trim(),
          secondaryEmail:
            detected.type === 'phone' && secondaryEmail.trim()
              ? secondaryEmail.trim()
              : undefined,
          password,
        });
        if (!res.ok || !res.user) {
          triggerError(res.error || 'Could not create your account right now.');
          return;
        }
        onAuthenticated(res.user, res.purchasedIds ?? [], true);
        return;
      }

      if (OTP_VERIFICATION_PAUSED) {
        triggerError('OTP verification is temporarily paused. Please log in with your password.');
        setLoginMethod('password');
        return;
      }

      const res = await sendOtpCode({
        mode,
        contact: contact.trim(),
        username: cleanUsername,
        webShownName: webShownName.trim(),
        secondaryEmail:
          detected.type === 'phone' && secondaryEmail.trim()
            ? secondaryEmail.trim()
            : undefined,
        password: mode === 'signup' ? password : undefined,
      });

      if (!res.ok || !res.challengeId) {
        triggerError(res.error || 'Could not send 6-digit OTP.');
        return;
      }

      setChallengeId(res.challengeId);
      setMaskedTarget(res.maskedTarget || detected.display);
      setDeliveryChannel(res.channel || (detected.type === 'phone' ? 'phone' : 'email'));
      setPreviewOtp(res.previewOtp || null);
      setPreviewNotice(res.previewNotice || null);
      setDigits(['', '', '', '', '', '']);
      setOtpStatus('idle');
      setAutofillPayload(null);
      setResendSec(30);
      setStep('otp');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? digits.join('');
    if (code.length !== 6) {
      setError('Enter all 6 digits of your verification code.');
      setOtpStatus('error');
      setOtpErrorKey((k) => k + 1);
      return;
    }
    if (submitting || otpStatus === 'success') return;
    setError(null);
    setOtpStatus('verifying');
    setSubmitting(true);
    let succeeded = false;
    try {
      const res = await verifyOtpCode(challengeId, code);
      if (!res.ok || !res.user) {
        setError(res.error || 'Invalid or expired OTP.');
        setOtpStatus('error');
        setOtpErrorKey((k) => k + 1);
        return;
      }
      succeeded = true;
      setOtpStatus('success');
      const verifiedUser = res.user;
      const purchasedIds = res.purchasedIds ?? [];
      const isSignup = Boolean(res.isSignup);
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
      successTimerRef.current = window.setTimeout(() => {
        onAuthenticated(verifiedUser, purchasedIds, isSignup);
      }, 550);
    } finally {
      if (!succeeded) {
        setSubmitting(false);
      }
    }
  };

  const renderStrengthAndMatch = () => (
    <div className="space-y-2">
      {/* Live strength bar */}
      {password.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#52525B] dark:text-[#A1A1AA]">Strength</span>
            <span
              className={`font-bold ${
                pwStrength.label === 'Strong'
                  ? 'text-[#3F6212] dark:text-[#A3E635]'
                  : pwStrength.label === 'Good'
                  ? 'text-[#52525B] dark:text-[#BEF264]'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {pwStrength.label}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E4E4E7] dark:bg-white/[0.1] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${pwStrength.percent}%` }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className={`h-full rounded-full ${
                pwStrength.label === 'Weak'
                  ? 'bg-red-500'
                  : pwStrength.label === 'Good'
                  ? 'bg-[#BEF264]'
                  : 'bg-[#A3E635]'
              }`}
            />
          </div>
        </div>
      )}

      {/* Toast after clicking Suggest Password */}
      <AnimatePresence>
        {suggestedToast && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            className="rounded-xl px-3 py-2 border border-[#A3E635]/60 bg-[#F7FEE7] dark:bg-[#A3E635]/12 flex items-center justify-between gap-2 text-[11px]"
          >
            <span className="font-semibold text-[#3F6212] dark:text-[#A3E635]">
              Strong password suggested &amp; filled!
            </span>
            <button
              type="button"
              onClick={handleCopySuggested}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] font-bold cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              {copiedSuggested ? (
                <>
                  <Check strokeWidth={2.6} className="h-3 w-3" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy strokeWidth={2.1} className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderGoogleBox = () => (
    <div className="pt-1 space-y-3">
      <div className="flex items-center gap-3 text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
        <span className="h-px flex-1 bg-[#E4E4E7] dark:bg-white/[0.1]" aria-hidden="true" />
        <span>or continue with Gmail</span>
        <span className="h-px flex-1 bg-[#E4E4E7] dark:bg-white/[0.1]" aria-hidden="true" />
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="relative inline-flex">
          <button
            type="button"
            aria-disabled="true"
            onClick={handleGoogleComingSoonClick}
            aria-label="Direct Google Login — Coming Soon"
            title="Coming Soon"
            className="h-[52px] w-[52px] rounded-2xl bg-white dark:bg-[#09090B] border border-[#D4D4D8] dark:border-white/[0.18] shadow-[0_6px_18px_-6px_rgba(9,9,11,0.14)] dark:shadow-[0_8px_22px_-8px_rgba(0,0,0,0.75)] flex items-center justify-center opacity-75 cursor-not-allowed transition-opacity hover:opacity-90 ql-focus"
          >
            <GoogleOfficialLogo className="h-6 w-6" />
          </button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 -right-3 px-1.5 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] border border-[#09090B]/15 font-mono text-[9px] font-bold uppercase tracking-wider leading-none shadow-sm"
          >
            Soon
          </span>
        </div>

        <span className="font-mono text-[10px] font-semibold tracking-wider uppercase text-[#52525B] dark:text-[#A1A1AA]">
          Coming Soon
        </span>

        <AnimatePresence>
          {googleSoonToast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="w-full rounded-2xl px-3.5 py-2.5 border border-[#A3E635]/55 bg-[#F7FEE7] dark:bg-[#A3E635]/12 text-[11.5px] font-medium text-center text-[#09090B] dark:text-white shadow-sm"
            >
              {OTP_VERIFICATION_PAUSED
                ? 'Direct Google Login is coming soon! Please sign up or log in with your Password for now.'
                : 'Direct Google Login is coming soon! Please use Email/Mobile OTP or Password for now.'}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  const suggestPill = (
    <button
      type="button"
      onClick={handleSuggestPassword}
      className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-[#F7FEE7] dark:bg-[#A3E635]/15 border border-[#BEF264] dark:border-[#A3E635]/45 text-[10.5px] font-bold text-[#3F6212] dark:text-[#A3E635] hover:bg-[#A3E635] hover:text-[#09090B] cursor-pointer transition-colors ql-focus"
    >
      <Sparkles strokeWidth={2.2} className="h-3 w-3" aria-hidden="true" />
      <span>Suggest Password</span>
    </button>
  );

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-6 px-1">
      <motion.div
        key={shakeKey}
        initial={shakeKey > 0 ? { x: -6 } : { opacity: 0, y: 12 }}
        animate={shakeKey > 0 ? { x: [0, -6, 6, -3, 3, 0] } : { opacity: 1, y: 0 }}
        transition={
          shakeKey > 0
            ? { duration: 0.28, ease: 'easeOut' }
            : { type: 'spring', stiffness: 320, damping: 26 }
        }
        className="w-full max-w-[456px] rounded-3xl p-6 sm:p-8 ql-floating-modal bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12]"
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
              : mode === 'login'
              ? OTP_VERIFICATION_PAUSED
                ? 'Login with your Username, Email, or Mobile and Password.'
                : 'Login with your Password or 6-Digit OTP.'
              : 'Sign up with Email/Mobile and your custom password.'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'form' && (
            <motion.div
              key="auth-form-step"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {/* Crisp High-Contrast Top Pill Toggle: Sign Up | Login */}
              <div
                role="tablist"
                aria-label="Choose Sign Up or Login"
                className="grid grid-cols-2 p-1 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12]"
              >
                {(
                  [
                    { id: 'signup', label: 'Sign Up' },
                    { id: 'login', label: 'Login' },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSwitchMode(tab.id)}
                      className={`relative py-2.5 rounded-full text-sm tracking-[-0.01em] transition-colors cursor-pointer ql-focus ${
                        active
                          ? 'text-[#09090B] font-bold'
                          : 'text-[#27272A] dark:text-[#E4E4E7] hover:text-[#09090B] dark:hover:text-white font-semibold'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#A3E635] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {mode === 'signup' ? (
                <form onSubmit={handleSendOtp} className="space-y-3.5">
                  {/* Username & Web Shown Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="ql-username"
                        className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
                      >
                        Username
                      </label>
                      <div className="relative">
                        <AtSign strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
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
                          className="w-full h-11 pl-8 pr-3 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] font-mono text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="ql-display-name"
                        className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
                      >
                        Web Shown Name
                      </label>
                      <div className="relative">
                        <UserIcon strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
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
                          className="w-full h-11 pl-8 pr-3 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Email or Mobile Number */}
                  <div>
                    <label
                      htmlFor="ql-contact"
                      className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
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
                        placeholder="you@gmail.com or +91 98765 43210"
                        className="w-full h-11 pl-10 pr-24 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                      />
                      {detected.type !== 'invalid' && (
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 text-[10px] font-mono font-bold text-[#3F6212] dark:text-[#A3E635]">
                          {detected.type === 'phone' ? 'SMS • +91' : 'Email'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Optional backup email for phone signups */}
                  {detected.type === 'phone' && (
                    <div>
                      <label
                        htmlFor="ql-secondary-email"
                        className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
                      >
                        Backup Email <span className="font-normal text-[#71717A]">(optional, for receipts)</span>
                      </label>
                      <input
                        id="ql-secondary-email"
                        type="email"
                        maxLength={120}
                        value={secondaryEmail}
                        onChange={(e) => setSecondaryEmail(e.target.value)}
                        placeholder="ravi@college.in"
                        className="w-full h-10 px-3.5 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-xs text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]"
                      />
                    </div>
                  )}

                  {/* Create Password + Suggest Strong Password */}
                  <div className="space-y-2.5">
                    <PasswordInputField
                      id="ql-create-password"
                      label="Create Password"
                      value={password}
                      onChange={(val) => {
                        setPassword(val);
                        if (error) setError(null);
                      }}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      showPassword={showCreatePw}
                      onToggleShow={() => setShowCreatePw((v) => !v)}
                      rightSlot={suggestPill}
                      ariaInvalid={Boolean(password.length > 0 && password.length < 8)}
                    />
                    {renderStrengthAndMatch()}

                    <PasswordInputField
                      id="ql-confirm-password"
                      label="Re-enter your password"
                      value={confirmPassword}
                      onChange={(val) => {
                        setConfirmPassword(val);
                        if (error) setError(null);
                      }}
                      placeholder="Type the same password again"
                      autoComplete="new-password"
                      showPassword={showConfirmPw}
                      onToggleShow={() => setShowConfirmPw((v) => !v)}
                      ariaInvalid={passwordsMismatch}
                    />
                    {passwordsMatch && (
                      <p role="status" className="text-[11px] font-bold text-[#3F6212] dark:text-[#A3E635] flex items-center gap-1">
                        <Check strokeWidth={2.8} className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Passwords match</span>
                      </p>
                    )}
                    {passwordsMismatch && (
                      <p role="alert" className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                        Passwords do not match
                      </p>
                    )}
                  </div>

                  {/* Square Google / Gmail Account Chooser */}
                  {renderGoogleBox()}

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
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#09090B] border border-red-500/45 text-xs text-[#09090B] dark:text-white"
                    >
                      <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      !passwordsMatch ||
                      password.length < 8 ||
                      !policyAccepted ||
                      !ageConfirmed
                    }
                    className="w-full h-12 min-h-[48px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ql-btn-primary ql-focus"
                  >
                    {submitting ? (
                      <QubitBouncingLoader size="sm" tone="dark" label="Creating account" />
                    ) : (
                      <>
                        <span>
                          {OTP_VERIFICATION_PAUSED
                            ? 'Create Account'
                            : 'Create Account & Verify OTP'}
                        </span>
                        <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-[#52525B] dark:text-[#A1A1AA] pt-1">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('login')}
                      className="font-bold text-[#3F6212] dark:text-[#A3E635] underline cursor-pointer ql-focus rounded-sm"
                    >
                      Login
                    </button>
                  </p>
                </form>
              ) : (
                <div className="space-y-3.5">
                  {/* Login method switcher: Password | 6-Digit OTP (hidden while OTP is paused) */}
                  {!OTP_VERIFICATION_PAUSED && (
                    <div className="grid grid-cols-2 p-1 rounded-full bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1]">
                      {(
                        [
                          { id: 'password', label: 'Password' },
                          { id: 'otp', label: '6-Digit OTP' },
                        ] as const
                      ).map((m) => {
                        const active = loginMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setLoginMethod(m.id);
                              setError(null);
                            }}
                            className={`py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ql-focus ${
                              active
                                ? 'bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]'
                                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {OTP_VERIFICATION_PAUSED || loginMethod === 'password' ? (
                    <form onSubmit={handlePasswordLoginSubmit} className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="ql-login-id"
                          className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
                        >
                          Username, Email, or Mobile
                        </label>
                        <div className="relative">
                          <Mail strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
                          <input
                            id="ql-login-id"
                            type="text"
                            autoComplete="username"
                            maxLength={120}
                            value={loginIdentifier}
                            onChange={(e) => {
                              setLoginIdentifier(e.target.value);
                              if (error) setError(null);
                            }}
                            placeholder="ravi_dev or you@gmail.com"
                            className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                          />
                        </div>
                      </div>

                      <PasswordInputField
                        id="ql-login-password"
                        label="Password"
                        value={loginPassword}
                        onChange={(val) => {
                          setLoginPassword(val);
                          if (error) setError(null);
                        }}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        showPassword={showLoginPw}
                        onToggleShow={() => setShowLoginPw((v) => !v)}
                      />

                      {renderGoogleBox()}

                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#09090B] border border-red-500/45 text-xs text-[#09090B] dark:text-white"
                        >
                          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                          <span>{error}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !loginPassword || loginIdentifier.trim().length < 3}
                        className="w-full h-12 min-h-[48px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ql-btn-primary ql-focus"
                      >
                        {submitting ? (
                          <QubitBouncingLoader size="sm" tone="dark" label="Logging in" />
                        ) : (
                          <>
                            <span>Login</span>
                            <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleSendOtp} className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="ql-contact-login"
                          className="block text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-1.5"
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
                            id="ql-contact-login"
                            type="text"
                            autoComplete="username"
                            maxLength={120}
                            value={contact}
                            onChange={(e) => {
                              setContact(e.target.value);
                              if (error) setError(null);
                            }}
                            placeholder="you@gmail.com or +91 98765 43210"
                            className="w-full h-11 pl-10 pr-24 rounded-2xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
                          />
                          {detected.type !== 'invalid' && (
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 text-[10px] font-mono font-bold text-[#3F6212] dark:text-[#A3E635]">
                              {detected.type === 'phone' ? 'SMS • +91' : 'Email'}
                            </span>
                          )}
                        </div>
                      </div>

                      {renderGoogleBox()}

                      <label className="flex items-start gap-2.5 text-xs text-[#52525B] dark:text-[#D4D4D8] cursor-pointer pt-1">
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
                            Terms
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

                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#09090B] border border-red-500/45 text-xs text-[#09090B] dark:text-white"
                        >
                          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                          <span>{error}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !policyAccepted}
                        className="w-full h-12 min-h-[48px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ql-btn-primary ql-focus"
                      >
                        {submitting ? (
                          <QubitBouncingLoader size="sm" tone="dark" label="Sending OTP" />
                        ) : (
                          <>
                            <span>Send 6-Digit OTP</span>
                            <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  <p className="text-center text-xs text-[#52525B] dark:text-[#A1A1AA] pt-1">
                    New to QubitLab?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('signup')}
                      className="font-bold text-[#3F6212] dark:text-[#A3E635] underline cursor-pointer ql-focus rounded-sm"
                    >
                      Sign Up
                    </button>
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {step === 'otp' && (
            <motion.div
              key="auth-otp-step"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {previewOtp && (
                <div className="rounded-2xl p-3 border border-[#A3E635]/50 bg-[#A3E635]/12 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#09090B] dark:text-white">
                      <ShieldCheck strokeWidth={1.8} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
                      <span>
                        Preview Mode OTP:{' '}
                        <strong className="font-mono tracking-widest text-[#3F6212] dark:text-[#A3E635]">
                          {previewOtp}
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={submitting || otpStatus === 'success'}
                      onClick={() => {
                        setError(null);
                        setOtpStatus('idle');
                        setAutofillPayload((prev) => ({
                          code: previewOtp,
                          seq: (prev?.seq ?? 0) + 1,
                        }));
                      }}
                      className="text-[11px] font-bold underline text-[#09090B] dark:text-[#A3E635] disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      Auto-fill
                    </button>
                  </div>
                  {previewNotice && (
                    <p className="text-[11px] leading-snug text-[#52525B] dark:text-[#A1A1AA] pl-6">
                      {previewNotice}
                    </p>
                  )}
                </div>
              )}

              <OtpDigitInput
                digits={digits}
                onDigitsChange={(next) => {
                  setDigits(next);
                  if (otpStatus === 'error') {
                    setOtpStatus('idle');
                    setError(null);
                  }
                }}
                onComplete={(code) => {
                  void handleVerifyOtp(code);
                }}
                status={otpStatus}
                errorShakeKey={otpErrorKey}
                disabled={submitting}
                autofillCode={autofillPayload}
              />

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#09090B] border border-red-500/45 text-xs text-[#09090B] dark:text-white"
                >
                  <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-500" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                disabled={
                  submitting ||
                  otpStatus === 'verifying' ||
                  otpStatus === 'success' ||
                  digits.join('').length !== 6
                }
                onClick={() => handleVerifyOtp()}
                className="w-full h-12 min-h-[48px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ql-btn-primary ql-focus"
              >
                {otpStatus === 'success' ? (
                  <>
                    <CheckCircle2 strokeWidth={2.4} className="h-4 w-4" aria-hidden="true" />
                    <span>Verified!</span>
                  </>
                ) : submitting || otpStatus === 'verifying' ? (
                  <QubitBouncingLoader size="sm" tone="dark" label="Verifying OTP" />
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
                  disabled={otpStatus === 'success'}
                  onClick={() => {
                    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
                    setStep('form');
                    setError(null);
                    setOtpStatus('idle');
                    setAutofillPayload(null);
                    setPreviewOtp(null);
                    setPreviewNotice(null);
                  }}
                  className="inline-flex items-center gap-1 hover:text-[#09090B] dark:hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeft strokeWidth={1.8} className="h-3.5 w-3.5" />
                  <span>Change {deliveryChannel === 'phone' ? 'Number' : 'Email'}</span>
                </button>

                <button
                  type="button"
                  disabled={resendSec > 0 || submitting || otpStatus === 'success'}
                  onClick={() => {
                    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
                    setStep('form');
                    setError(null);
                    setOtpStatus('idle');
                    setAutofillPayload(null);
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
