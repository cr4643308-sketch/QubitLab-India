import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Compass } from 'lucide-react';
import type { AppRoute } from '../types/store';

interface StickyMobileCtaProps {
  visible: boolean;
  onNavigate: (route: AppRoute) => void;
  onExploreCategories: () => void;
}

/**
 * High-contrast sticky mobile bar (hidden on md+ desktop) shown only after
 * the user scrolls past the hero CTAs on HomePage.
 */
export function StickyMobileCta({
  visible,
  onNavigate,
  onExploreCategories,
}: StickyMobileCtaProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl p-2 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md border border-[#E4E4E7] dark:border-white/[0.14] shadow-2xl flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => onNavigate({ page: 'pricing' })}
            className="flex-1 h-11 min-h-[44px] px-4 rounded-xl bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all"
          >
            <span>Get Started</span>
            <ArrowRight strokeWidth={2.2} className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onExploreCategories}
            className="h-11 min-h-[44px] px-4 rounded-xl border border-[#D4D4D8] dark:border-white/20 bg-white dark:bg-[#111114] text-[#09090B] dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-colors shrink-0"
          >
            <Compass strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vaults</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
