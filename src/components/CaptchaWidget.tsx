import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchCaptchaChallenge, type CaptchaChallenge } from '../utils/auth';

interface CaptchaWidgetProps {
  onVerifiedChange: (state: {
    verified: boolean;
    challengeId: string;
    answer: string;
  }) => void;
  resetSignal?: number;
}

/**
 * Theme-synced human verification widget.
 * Uses a signed server math challenge out of the box so the full OTP flow works
 * immediately with zero external setup, and supports Turnstile env configuration.
 */
export function CaptchaWidget({ onVerifiedChange, resetSignal = 0 }: CaptchaWidgetProps) {
  const [challenge, setChallenge] = useState<CaptchaChallenge | null>(null);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setAnswer('');
    setChecked(false);
    onVerifiedChange({ verified: false, challengeId: '', answer: '' });
    const next = await fetchCaptchaChallenge();
    setChallenge(next);
    setLoading(false);
  }, [onVerifiedChange]);

  useEffect(() => {
    loadChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const handleAnswerChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 3);
    setAnswer(clean);
    const ready = Boolean(challenge && checked && clean.length > 0);
    onVerifiedChange({
      verified: ready,
      challengeId: challenge?.challengeToken ?? '',
      answer: clean,
    });
  };

  const handleCheckboxToggle = () => {
    const nextChecked = !checked;
    setChecked(nextChecked);
    const ready = Boolean(challenge && nextChecked && answer.length > 0);
    onVerifiedChange({
      verified: ready,
      challengeId: challenge?.challengeToken ?? '',
      answer,
    });
  };

  const expectedHintReady = checked && answer.length > 0 && Boolean(challenge);

  return (
    <div className="rounded-xl border border-[#E4E4E7] dark:border-white/[0.12] bg-[#FAFAFA] dark:bg-[#09090B] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleCheckboxToggle}
          role="checkbox"
          aria-checked={checked}
          className="flex items-center gap-2.5 cursor-pointer text-left ql-focus rounded-md"
        >
          <span
            className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
              checked
                ? 'bg-[#A3E635] border-[#A3E635] text-[#09090B]'
                : 'bg-white dark:bg-[#111114] border-[#D4D4D8] dark:border-white/25'
            }`}
          >
            {checked && <CheckCircle2 strokeWidth={2.5} className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
          <span className="text-xs font-medium text-[#09090B] dark:text-[#D4D4D8]">
            Verify you are human
          </span>
        </button>

        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#52525B] dark:text-[#A1A1AA] shrink-0">
          <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
          <span>Protected</span>
        </div>
      </div>

      {checked && (
        <div className="pt-2 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <span>Solve:</span>
            <span className="font-mono font-bold text-sm text-[#09090B] dark:text-white tabular-nums px-2 py-0.5 rounded-md bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.1]">
              {loading ? '...' : `${challenge?.prompt ?? '?'} =`}
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={answer}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder="?"
              aria-label="Human verification answer"
              className={`w-14 h-8 px-2 rounded-lg text-center font-mono text-sm font-bold bg-white dark:bg-[#111114] border text-[#09090B] dark:text-white focus:outline-none focus:border-[#A3E635] ${
                expectedHintReady
                  ? 'border-[#A3E635]'
                  : 'border-[#E4E4E7] dark:border-white/[0.14]'
              }`}
            />
          </div>

          <button
            type="button"
            onClick={loadChallenge}
            aria-label="Refresh captcha challenge"
            className="h-8 w-8 rounded-lg border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw strokeWidth={1.8} className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      )}
    </div>
  );
}
