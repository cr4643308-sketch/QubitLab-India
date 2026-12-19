import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';

export type OtpVisualStatus = 'idle' | 'verifying' | 'success' | 'error';

interface OtpDigitInputProps {
  digits: string[];
  onDigitsChange: (next: string[]) => void;
  onComplete: (code: string) => void;
  status: OtpVisualStatus;
  errorShakeKey?: number;
  disabled?: boolean;
  /** Optional external autofill code (e.g. Trial Mode auto-fill button) to animate in with 35ms stagger */
  autofillCode?: { code: string; seq: number } | null;
}

interface OtpCredentialResult {
  code?: string;
}

interface OtpCredentialOptions extends CredentialRequestOptions {
  otp?: { transport: string[] };
}

const OTP_LENGTH = 6;

/**
 * Animated 6-digit OTP input with:
 * - Native OS autofill (`autoComplete="one-time-code"`, `inputMode="numeric"`, `pattern="[0-9]*"`)
 * - Android WebOTP API (`navigator.credentials.get({ otp: { transport: ['sms'] } })`) with AbortController cleanup
 * - Staggered 35ms pop animation on paste / autofill + instant auto-submit
 * - Tactile Idle, Focus lift, Verifying sequential lime wave, Success flash + checkmark, and Error shake
 */
export function OtpDigitInput({
  digits,
  onDigitsChange,
  onComplete,
  status,
  errorShakeKey = 0,
  disabled = false,
  autofillCode = null,
}: OtpDigitInputProps) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const staggerTimersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);
  const onDigitsChangeRef = useRef(onDigitsChange);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onDigitsChangeRef.current = onDigitsChange;
  }, [onComplete, onDigitsChange]);

  const clearStaggerTimers = useCallback(() => {
    staggerTimersRef.current.forEach((id) => window.clearTimeout(id));
    staggerTimersRef.current = [];
  }, []);

  useEffect(() => clearStaggerTimers, [clearStaggerTimers]);

  // Animate staggered 35ms fill across all 6 boxes, then auto-submit
  const fillWithStagger = useCallback(
    (raw: string, autoSubmit = true) => {
      const onlyDigits = raw.replace(/\D/g, '').slice(0, OTP_LENGTH);
      if (!onlyDigits) return;
      clearStaggerTimers();

      const chars = onlyDigits.split('');
      const working = ['', '', '', '', '', ''];

      chars.forEach((char, idx) => {
        const timerId = window.setTimeout(() => {
          working[idx] = char;
          onDigitsChangeRef.current([...working]);
          if (idx === chars.length - 1) {
            inputRefs.current[Math.min(OTP_LENGTH - 1, idx)]?.focus();
            if (autoSubmit && chars.length === OTP_LENGTH) {
              window.setTimeout(() => {
                onCompleteRef.current(chars.join(''));
              }, 80);
            }
          }
        }, idx * 35);
        staggerTimersRef.current.push(timerId);
      });
    },
    [clearStaggerTimers]
  );

  // Trigger staggered fill when parent passes a Trial Mode autofill code
  const lastSeqRef = useRef<number>(0);
  useEffect(() => {
    if (!autofillCode || autofillCode.seq === lastSeqRef.current) return;
    lastSeqRef.current = autofillCode.seq;
    fillWithStagger(autofillCode.code, true);
  }, [autofillCode, fillWithStagger]);

  // Focus first box on mount & smoothly refocus on error shake
  useEffect(() => {
    const id = window.setTimeout(() => inputRefs.current[0]?.focus(), 140);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (status === 'error' && errorShakeKey > 0) {
      const id = window.setTimeout(() => {
        const firstEmpty = digits.findIndex((d) => !d);
        const target = firstEmpty === -1 ? 0 : firstEmpty;
        inputRefs.current[target]?.focus();
        inputRefs.current[target]?.select();
      }, 280);
      return () => window.clearTimeout(id);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorShakeKey, status]);

  // Android WebOTP API — silently auto-reads incoming SMS OTPs on supported browsers
  useEffect(() => {
    if (typeof window === 'undefined' || !('OTPCredential' in window)) return;
    if (!navigator.credentials || typeof navigator.credentials.get !== 'function') return;

    const ac = new AbortController();
    let cancelled = false;

    const listenForSmsOtp = async () => {
      try {
        const opts: OtpCredentialOptions = {
          otp: { transport: ['sms'] },
          signal: ac.signal,
        };
        const credential = (await navigator.credentials.get(opts)) as OtpCredentialResult | null;
        if (cancelled || !credential?.code) return;
        const clean = credential.code.replace(/\D/g, '').slice(0, OTP_LENGTH);
        if (clean.length === OTP_LENGTH) {
          fillWithStagger(clean, true);
        }
      } catch {
        // Ignored safely when unsupported, aborted on unmount, or dismissed by user
      }
    };

    listenForSmsOtp();
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [fillWithStagger]);

  const handleChange = (idx: number, raw: string) => {
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = [...digits];
      next[idx] = '';
      onDigitsChange(next);
      return;
    }

    // Handles iOS/Android one-tap autofill or multi-digit paste inside a single box
    if (onlyDigits.length > 1) {
      fillWithStagger(onlyDigits, true);
      return;
    }

    const next = [...digits];
    next[idx] = onlyDigits;
    onDigitsChange(next);

    if (idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    } else if (next.every((d) => d.length === 1)) {
      window.setTimeout(() => onCompleteRef.current(next.join('')), 60);
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    fillWithStagger(pasted, true);
  };

  return (
    <div className="space-y-3">
      <motion.div
        key={`otp-row-${status === 'error' ? errorShakeKey : 0}`}
        animate={
          status === 'error'
            ? { x: [0, -8, 8, -6, 6, -3, 3, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="grid grid-cols-6 gap-2 sm:gap-2.5"
        onPaste={handlePaste}
        aria-label="6-digit OTP code"
      >
        {digits.map((digit, idx) => {
          const isFocused = focusedIdx === idx;
          const isVerifying = status === 'verifying';
          const isSuccess = status === 'success';
          const isError = status === 'error';

          return (
            <motion.div
              key={idx}
              animate={
                isVerifying
                  ? {
                      y: [0, -5, 0],
                      scale: [1, 1.04, 1],
                    }
                  : isSuccess
                  ? { scale: [1, 1.08, 1], y: 0 }
                  : isFocused
                  ? { y: -2, scale: 1.03 }
                  : { y: 0, scale: 1 }
              }
              transition={
                isVerifying
                  ? {
                      duration: 0.75,
                      repeat: Infinity,
                      delay: idx * 0.09,
                      ease: 'easeInOut',
                    }
                  : { type: 'spring', stiffness: 420, damping: 24 }
              }
              className={`relative h-12 sm:h-14 w-full rounded-2xl border overflow-hidden transition-colors duration-200 ${
                isSuccess
                  ? 'border-[#A3E635] bg-[#F7FEE7] dark:bg-[#A3E635]/15 shadow-[0_0_18px_-4px_rgba(163,230,53,0.55)]'
                  : isError
                  ? 'border-red-500 bg-red-500/[0.06] shadow-[0_0_16px_-4px_rgba(239,68,68,0.5)]'
                  : isVerifying
                  ? 'border-[#A3E635] bg-[#FAFAFA] dark:bg-[#09090B] shadow-[0_0_14px_-5px_rgba(163,230,53,0.45)]'
                  : isFocused
                  ? 'border-[#A3E635] bg-white dark:bg-[#09090B] shadow-[0_0_18px_-4px_rgba(163,230,53,0.45)]'
                  : digit
                  ? 'border-[#A3E635]/55 bg-white dark:bg-[#09090B]'
                  : 'border-[#E4E4E7] dark:border-white/[0.14] bg-[#FAFAFA] dark:bg-[#09090B]'
              }`}
            >
              {/* Animated visual character pop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xl font-bold text-[#09090B] dark:text-white"
              >
                <AnimatePresence mode="popLayout">
                  {digit && (
                    <motion.span
                      key={`${idx}-${digit}`}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: [0.7, 1.1, 1], opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
                    >
                      {digit}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <input
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={OTP_LENGTH}
                disabled={disabled || isVerifying || isSuccess}
                value={digit}
                aria-label={`OTP digit ${idx + 1}`}
                aria-invalid={isError}
                onFocus={() => setFocusedIdx(idx)}
                onBlur={() => setFocusedIdx((prev) => (prev === idx ? null : prev))}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="relative z-10 h-full w-full bg-transparent text-center font-mono text-xl font-bold text-transparent caret-[#3F6212] dark:caret-[#A3E635] focus:outline-none disabled:cursor-not-allowed"
              />
            </motion.div>
          );
        })}
      </motion.div>

      <AnimatePresence>
        {status === 'success' && (
          <motion.div
            key="otp-verified-toast"
            role="status"
            initial={{ opacity: 0, scale: 0.85, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="flex items-center justify-center gap-2 text-xs font-bold text-[#3F6212] dark:text-[#A3E635]"
          >
            <span className="h-5 w-5 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center shadow-[0_0_12px_rgba(163,230,53,0.55)]">
              <Check strokeWidth={3} className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>Code verified! Signing you in...</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
