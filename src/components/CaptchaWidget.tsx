import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  checkCaptchaAnswer,
  fetchCaptchaChallenge,
  type CaptchaChallenge,
} from '../utils/auth';

interface CaptchaWidgetProps {
  onVerifiedChange: (state: {
    verified: boolean;
    challengeId: string;
    answer: string;
  }) => void;
  resetSignal?: number;
}

/**
 * Super-easy, always-visible math human verification (+, -, ×, ÷)
 * with snappy Framer Motion typing pop, focused lime lift, success badge pop,
 * and shake-to-retry error feedback.
 */
export function CaptchaWidget({ onVerifiedChange, resetSignal = 0 }: CaptchaWidgetProps) {
  const [challenge, setChallenge] = useState<CaptchaChallenge | null>(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [popKey, setPopKey] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeChallengeIdRef = useRef('');
  const checkSeqRef = useRef(0);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setChecking(false);
    setLoadError(false);
    setAnswer('');
    setIsCorrect(false);
    setIsWrong(false);
    checkSeqRef.current += 1;
    onVerifiedChange({ verified: false, challengeId: '', answer: '' });

    let next = await fetchCaptchaChallenge();
    if (!next || !next.prompt || !next.challengeToken) {
      await new Promise((r) => window.setTimeout(r, 350));
      next = await fetchCaptchaChallenge();
    }

    if (next && next.prompt && next.challengeToken) {
      activeChallengeIdRef.current = next.challengeToken;
      setChallenge(next);
      setLoadError(false);
    } else {
      activeChallengeIdRef.current = '';
      setChallenge(null);
      setLoadError(true);
    }
    setLoading(false);
  }, [onVerifiedChange]);

  useEffect(() => {
    loadChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const handleAnswerChange = async (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 3);
    setAnswer(clean);
    setPopKey((k) => k + 1);
    setIsWrong(false);

    if (!challenge || !clean) {
      setChecking(false);
      setIsCorrect(false);
      onVerifiedChange({ verified: false, challengeId: '', answer: '' });
      return;
    }

    const seq = ++checkSeqRef.current;
    const token = challenge.challengeToken;
    setChecking(true);
    const ok = await checkCaptchaAnswer(token, clean);

    if (seq !== checkSeqRef.current || activeChallengeIdRef.current !== token) {
      return;
    }
    setChecking(false);

    if (ok) {
      setIsCorrect(true);
      setIsWrong(false);
      onVerifiedChange({
        verified: true,
        challengeId: token,
        answer: clean,
      });
    } else {
      setIsCorrect(false);
      onVerifiedChange({ verified: false, challengeId: '', answer: '' });
      // Trigger shake + inline error cleanly once 2+ digits are typed and don't match
      if (clean.length >= 2) {
        setIsWrong(true);
        setShakeKey((k) => k + 1);
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    }
  };

  return (
    <motion.div
      animate={
        isWrong
          ? { x: [0, -8, 8, -6, 6, -3, 3, 0] }
          : { x: 0 }
      }
      key={`captcha-wrap-${shakeKey}`}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`rounded-2xl border p-3.5 transition-all duration-200 ${
        isCorrect
          ? 'border-[#A3E635] bg-[#F7FEE7] dark:bg-[#A3E635]/12 shadow-[0_0_24px_-6px_rgba(163,230,53,0.5)]'
          : isWrong
          ? 'border-red-500/75 bg-red-500/[0.04] shadow-[0_0_18px_-6px_rgba(239,68,68,0.45)]'
          : focused
          ? 'border-[#A3E635]/70 bg-[#FAFAFA] dark:bg-[#09090B] shadow-[0_0_18px_-8px_rgba(163,230,53,0.35)]'
          : 'border-[#E4E4E7] dark:border-white/[0.12] bg-[#FAFAFA] dark:bg-[#09090B]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#09090B] dark:text-white">
          <ShieldCheck
            strokeWidth={2}
            className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0"
            aria-hidden="true"
          />
          <span>Human Verification</span>
        </div>

        <AnimatePresence mode="wait">
          {isCorrect ? (
            <motion.span
              key="captcha-verified-pill"
              role="status"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 1.12, 1], opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] font-mono text-[10px] font-bold shadow-[0_0_12px_rgba(163,230,53,0.5)]"
            >
              <Check strokeWidth={2.8} className="h-3 w-3" aria-hidden="true" />
              <span>Verified</span>
            </motion.span>
          ) : checking ? (
            <motion.span
              key="captcha-checking-pill"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#3F6212] dark:text-[#A3E635]"
            >
              <Loader2 strokeWidth={2.2} className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>Checking</span>
            </motion.span>
          ) : (
            <motion.span
              key="captcha-idle-pill"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-mono text-[10px] text-[#52525B] dark:text-[#A1A1AA]"
            >
              Quick Math
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <motion.span
            key={challenge?.challengeToken ?? 'loading'}
            initial={{ scale: 0.92, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            aria-live="polite"
            className="inline-flex items-center justify-center min-w-[96px] h-10 px-3 rounded-xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.14] font-mono text-[15px] font-bold tracking-wide text-[#09090B] dark:text-white tabular-nums shrink-0"
          >
            {loading ? (
              <Loader2 strokeWidth={2} className="h-4 w-4 animate-spin text-[#3F6212] dark:text-[#A3E635]" aria-label="Loading math question" />
            ) : loadError ? (
              <span className="text-[11px] font-sans font-semibold text-red-600 dark:text-red-400">
                Tap refresh
              </span>
            ) : (
              `${challenge?.prompt} = ?`
            )}
          </motion.span>

          <motion.div
            animate={
              focused && !isWrong
                ? { y: -2, scale: 1.02 }
                : { y: 0, scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="relative"
          >
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              disabled={loading || loadError}
              value={answer}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder="Ans"
              aria-label={
                challenge?.prompt
                  ? `Solve ${challenge.prompt}`
                  : 'Human verification math answer'
              }
              aria-invalid={isWrong}
              className={`w-20 h-10 px-3 rounded-xl text-center font-mono text-base font-bold bg-white dark:bg-[#111114] border text-[#09090B] dark:text-white placeholder:text-xs placeholder:font-normal placeholder:text-[#71717A] focus:outline-none transition-all disabled:opacity-50 ${
                isCorrect
                  ? 'border-[#3F6212] dark:border-[#A3E635] ring-2 ring-[#A3E635]/35 shadow-[0_0_16px_-4px_rgba(163,230,53,0.45)]'
                  : isWrong
                  ? 'border-red-500 ring-2 ring-red-500/25'
                  : focused
                  ? 'border-[#A3E635] ring-2 ring-[#A3E635]/25 shadow-[0_0_14px_-4px_rgba(163,230,53,0.35)]'
                  : 'border-[#D4D4D8] dark:border-white/[0.16]'
              }`}
            />
            {/* Snappy visual pop ring on every typed digit */}
            <AnimatePresence>
              {answer.length > 0 && popKey > 0 && !isWrong && (
                <motion.span
                  key={popKey}
                  aria-hidden="true"
                  initial={{ scale: 0.7, opacity: 0.75 }}
                  animate={{ scale: 1.15, opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#A3E635]"
                />
              )}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence>
            {isCorrect && (
              <motion.span
                key="captcha-check-badge"
                aria-hidden="true"
                initial={{ scale: 0, rotate: -20, opacity: 0 }}
                animate={{ scale: [0, 1.15, 1], rotate: 0, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 440, damping: 20 }}
                className="h-7 w-7 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(163,230,53,0.55)]"
              >
                <Check strokeWidth={3} className="h-4 w-4" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92, rotate: -25 }}
          onClick={loadChallenge}
          aria-label="Generate a new easy math question"
          title="New question"
          className="h-10 w-10 rounded-xl border border-[#E4E4E7] dark:border-white/[0.14] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#D4D4D8] hover:border-[#A3E635] hover:text-[#09090B] dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0 ql-focus"
        >
          <RefreshCw
            strokeWidth={1.9}
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </motion.button>
      </div>

      <AnimatePresence>
        {isWrong && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-2 text-[11px] font-medium text-red-600 dark:text-red-400"
          >
            Not quite — double check the answer or tap refresh for a new question.
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
