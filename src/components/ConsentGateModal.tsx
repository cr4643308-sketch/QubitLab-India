import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Cookie,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import type { ConsentChoice } from '../utils/consent';

interface ConsentGateModalProps {
  open: boolean;
  onAccept: (choice: ConsentChoice) => void;
}

type PreviewTab = 'cookies' | 'privacy' | 'terms';

const POLICY_PREVIEWS: Record<
  PreviewTab,
  { title: string; icon: typeof Cookie; points: string[] }
> = {
  cookies: {
    title: 'Cookie Policy',
    icon: Cookie,
    points: [
      'Theme Preference — remembers your White or Dark theme between visits.',
      'Secure Login Session — keeps you signed in using an encrypted session token.',
      'Code Lab Workspace & Learning Progress — saves your drafts and checklists locally.',
      'Zero ad networks or tracking pixels. Optional analytics stay off unless you choose Accept All.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    points: [
      'We collect only essentials: Username, Display Name, Email or Mobile OTP contact, and UPI Order/UTR records.',
      'No home address, date of birth, or unnecessary personal details required.',
      'You can clear browser storage or permanently delete your account anytime from Delete Data.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    icon: FileText,
    points: [
      'One-time personal license for study, college submissions, interviews, and portfolio projects.',
      'Transparent INR pricing with 0% gateway fee and no hidden charges.',
      'Code Lab and cybersecurity study content are strictly for learning and authorized labs.',
    ],
  },
};

export function ConsentGateModal({ open, onAccept }: ConsentGateModalProps) {
  const [cookieChoice, setCookieChoice] = useState<ConsentChoice>('essential');
  const [agreed, setAgreed] = useState(false);
  const [expandedTab, setExpandedTab] = useState<PreviewTab | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Lock background scroll and focus dialog when gate is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 60);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  const handleToggleTab = (tab: PreviewTab) => {
    setExpandedTab((prev) => (prev === tab ? null : tab));
  };

  const handleContinue = () => {
    if (!agreed) return;
    onAccept(cookieChoice);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="consent-gate-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-white/55 dark:bg-[#09090B]/65 backdrop-blur-md overflow-y-auto"
        >
          {/* Ambient soft lime glow floating behind modal */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed h-72 w-72 rounded-full bg-[#A3E635]/20 dark:bg-[#A3E635]/15 blur-3xl"
          />

          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ql-consent-gate-title"
            aria-describedby="ql-consent-gate-desc"
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.86, y: 18 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative w-full max-w-[460px] my-auto rounded-3xl p-6 sm:p-7 ql-floating-modal border border-[#E4E4E7] dark:border-white/[0.14] bg-white/95 dark:bg-[#111114]/95 space-y-5 outline-none"
          >
            {/* Header */}
            <div className="space-y-3 text-center">
              <div className="flex justify-center">
                <QubitLogo size="sm" />
              </div>
              <h2
                id="ql-consent-gate-title"
                className="font-serif italic text-3xl sm:text-[34px] leading-[1.08] tracking-[-0.01em] text-[#09090B] dark:text-white"
              >
                Before you step into{' '}
                <span className="underline decoration-[#A3E635] decoration-2 underline-offset-[6px]">
                  QubitLab.
                </span>
              </h2>
              <p
                id="ql-consent-gate-desc"
                className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto"
              >
                We keep your experience private, fast, and ad-free. Review our essentials below and confirm once to unlock the site.
              </p>
            </div>

            {/* Quick Inline Expandable Policy Previews (No Dead Navigation Loops) */}
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {(['cookies', 'privacy', 'terms'] as PreviewTab[]).map((tab) => {
                  const cfg = POLICY_PREVIEWS[tab];
                  const Icon = cfg.icon;
                  const active = expandedTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      aria-expanded={active}
                      onClick={() => handleToggleTab(tab)}
                      className={`h-10 px-2.5 rounded-2xl border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-all ql-focus ${
                        active
                          ? 'border-[#3F6212] dark:border-[#A3E635] bg-[#F7FEE7] dark:bg-[#A3E635]/15 text-[#09090B] dark:text-white'
                          : 'border-[#E4E4E7] dark:border-white/[0.12] bg-[#FAFAFA] dark:bg-[#09090B] text-[#52525B] dark:text-[#D4D4D8] hover:border-[#A3E635]'
                      }`}
                    >
                      <Icon strokeWidth={1.8} className="h-3.5 w-3.5 shrink-0 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                      <span className="truncate">
                        {tab === 'cookies' ? 'Cookies' : tab === 'privacy' ? 'Privacy' : 'Terms'}
                      </span>
                      <ChevronDown
                        strokeWidth={2}
                        className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                          active ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <AnimatePresence initial={false}>
                {expandedTab && (
                  <motion.div
                    key={expandedTab}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl p-3.5 bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] space-y-1.5">
                      <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#3F6212] dark:text-[#A3E635]">
                        {POLICY_PREVIEWS[expandedTab].title}
                      </p>
                      <ul className="space-y-1.5 text-[11.5px] text-[#52525B] dark:text-[#D4D4D8] leading-relaxed list-disc pl-4">
                        {POLICY_PREVIEWS[expandedTab].points.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cookie Preference Toggle (Optional Analytics Off by Default) */}
            <div className="space-y-1.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                Storage Preference
              </p>
              <div
                role="radiogroup"
                aria-label="Cookie storage preference"
                className="grid grid-cols-2 p-1 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1]"
              >
                {(
                  [
                    { id: 'essential', label: 'Essential Only' },
                    { id: 'accepted', label: 'Accept All' },
                  ] as const
                ).map((opt) => {
                  const selected = cookieChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setCookieChoice(opt.id)}
                      className={`relative h-9 rounded-full text-xs font-semibold cursor-pointer transition-colors ql-focus ${
                        selected
                          ? 'text-[#09090B] font-bold'
                          : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="consent-gate-choice-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#A3E635] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unified Confirmation Checkbox (Unchecked by Default) */}
            <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-[#E4E4E7] dark:border-white/[0.1] bg-[#FAFAFA] dark:bg-[#09090B] text-xs text-[#09090B] dark:text-[#E4E4E7] cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#A3E635] ql-focus shrink-0 cursor-pointer"
              />
              <span className="leading-snug">
                I agree to QubitLab&rsquo;s <strong>Cookie Policy</strong>,{' '}
                <strong>Privacy Policy</strong>, and{' '}
                <strong>Terms &amp; Conditions</strong>.
              </span>
            </label>

            {/* Primary Bubbly Lime Green CTA */}
            <motion.button
              type="button"
              disabled={!agreed}
              whileHover={agreed ? { y: -2, scale: 1.02 } : undefined}
              whileTap={agreed ? { scale: 0.96 } : undefined}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              onClick={handleContinue}
              className="w-full h-12 min-h-[48px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ql-btn-primary ql-focus"
            >
              <span>Accept &amp; Continue</span>
              <ArrowRight strokeWidth={2.4} className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
