import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie } from 'lucide-react';
import {
  getStoredConsentRecord,
  setStoredConsent,
  subscribeToConsentChanges,
  type ConsentChoice,
} from '../utils/consent';
import type { AppRoute } from '../types/store';

interface CookieBannerProps {
  onNavigate: (route: AppRoute) => void;
  suppressed?: boolean;
}

export function CookieBanner({ onNavigate, suppressed = false }: CookieBannerProps) {
  const [visible, setVisible] = useState(
    () => !suppressed && getStoredConsentRecord() === null
  );

  useEffect(() => {
    if (suppressed) {
      setVisible(false);
      return;
    }
    setVisible(getStoredConsentRecord() === null);
    return subscribeToConsentChanges((record) => {
      setVisible(record === null && !suppressed);
    });
  }, [suppressed]);

  const handleChoice = (choice: ConsentChoice) => {
    // Hide immediately, then persist across localStorage and listeners
    setVisible(false);
    setStoredConsent(choice, true);
  };

  return (
    <AnimatePresence>
      {!suppressed && visible && (
        <motion.aside
          key="ql-cookie-banner"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          role="region"
          aria-label="Cookie and storage consent preferences"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-3xl p-4 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-md border border-[#E4E4E7] dark:border-white/[0.12] ql-floating-modal flex flex-col gap-3"
        >
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-2xl bg-[#A3E635]/15 border border-[#A3E635]/40 text-[#3F6212] dark:text-[#A3E635] flex items-center justify-center shrink-0">
              <Cookie strokeWidth={1.8} className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs text-[#52525B] dark:text-[#D4D4D8] leading-relaxed">
              We use essential storage for your theme, login session, and Code Lab drafts. Optional analytics stay off unless you choose Accept All.{' '}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'cookie-policy' })}
                className="underline font-semibold text-[#3F6212] dark:text-[#A3E635] cursor-pointer ql-focus rounded-sm"
              >
                Cookie Policy
              </button>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleChoice('essential')}
              className="h-9 min-h-[36px] px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-xs font-semibold text-[#09090B] dark:text-[#D4D4D8] hover:border-[#A3E635] cursor-pointer transition-all ql-focus"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className="h-9 min-h-[36px] px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer ql-btn-primary ql-focus"
            >
              Accept All
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
