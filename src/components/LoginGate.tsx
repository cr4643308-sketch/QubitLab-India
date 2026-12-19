import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
} from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import { loginUser, NINE_DIGIT_REGEX, signUpUser } from '../utils/auth';
import { sanitizeIdentifier } from '../utils/sanitize';

interface LoginGateProps {
  onAuthenticated: (username: string) => void;
}

export function LoginGate({ onAuthenticated }: LoginGateProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const cleanId = sanitizeIdentifier(identifier);
      if (mode === 'signup') {
        const res = await signUpUser(cleanId, password);
        if (!res.ok || !res.username) {
          triggerError(res.error || 'Could not create account.');
          return;
        }
        onAuthenticated(res.username);
        return;
      }

      const res = await loginUser(cleanId, password);
      if (!res.ok || !res.username) {
        triggerError(res.error || 'Invalid credentials.');
        return;
      }
      onAuthenticated(res.username);
    } finally {
      setSubmitting(false);
    }
  };

  const digitCount = password.length;
  const isNineDigits = NINE_DIGIT_REGEX.test(password);

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-6">
      <motion.div
        key={shakeKey}
        initial={shakeKey > 0 ? { x: -6 } : { opacity: 0, y: 12 }}
        animate={shakeKey > 0 ? { x: [0, -6, 6, -3, 3, 0] } : { opacity: 1, y: 0 }}
        transition={
          shakeKey > 0
            ? { duration: 0.28, ease: 'easeOut' }
            : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
        }
        className="w-full max-w-[420px] rounded-2xl p-6 sm:p-8 ql-card-static"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-4">
            <QubitLogo size="lg" showWordmark={false} />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            {mode === 'login' ? (
              <>
                Sign in to <span className="ql-editorial-italic">QubitLab</span>
              </>
            ) : (
              <>
                Create your <span className="ql-editorial-italic">9-digit key</span>
              </>
            )}
          </h1>
          <p className="mt-1 text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {mode === 'login'
              ? 'Verified securely with one-way server hashing.'
              : 'Pick a unique username and an exact 9-digit key.'}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-full mb-6 bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08]">
          {(['login', 'signup'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setError(null);
                  setNotice(null);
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ql-user"
              className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
            >
              Username or Email
            </label>
            <div className="relative">
              <Mail strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
              <input
                id="ql-user"
                type="text"
                maxLength={80}
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="aarav@college.in"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="ql-key"
                className="text-xs font-medium text-[#09090B] dark:text-[#D4D4D8]"
              >
                9-Digit Access Key
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isNineDigits
                    ? 'text-[#65A30D] dark:text-[#A3E635] font-semibold'
                    : 'text-[#71717A]'
                }`}
              >
                {digitCount}/9 digits
              </span>
            </div>
            <div className="relative">
              <KeyRound strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
              <input
                id="ql-key"
                type={showPassword ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={9}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 9);
                  setPassword(onlyDigits);
                  if (error) setError(null);
                }}
                placeholder="•••••••••"
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] font-mono text-sm tracking-wider text-[#09090B] dark:text-white placeholder:tracking-normal placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide key' : 'Show key'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#71717A] hover:text-[#09090B] dark:hover:text-white cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff strokeWidth={1.75} className="h-4 w-4" />
                ) : (
                  <Eye strokeWidth={1.75} className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09090B] border border-[#09090B]/30 dark:border-white/30 text-xs text-[#09090B] dark:text-white"
              >
                <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}
            {notice && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#A3E635]/15 border border-[#A3E635]/50 text-xs text-[#09090B] dark:text-[#D4D4D8]"
              >
                <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-[#65A30D] dark:text-[#A3E635]" />
                <span>{notice}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer active:scale-[0.98] transition-all ql-focus"
          >
            {submitting ? (
              <Loader2 strokeWidth={2.2} className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In' : 'Create Key'}</span>
                <ArrowRight strokeWidth={2.2} className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E4E4E7] dark:bg-white/[0.08]" />
          <span className="text-[11px] font-mono text-[#71717A]">
            or continue with
          </span>
          <div className="h-px flex-1 bg-[#E4E4E7] dark:bg-white/[0.08]" />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {(['google', 'github', 'discord'] as const).map((provider) => (
            <button
              key={provider}
              type="button"
              onClick={() => {
                setError(null);
                setNotice('Social SSO opens at launch (1 Jan 2027). Please sign up with a 9-digit key.');
              }}
              className="h-10 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] hover:border-[#A3E635] flex items-center justify-center text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] capitalize cursor-pointer active:scale-[0.98] transition-all"
            >
              {provider}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
