import { ArrowLeft, Compass, TerminalSquare } from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import type { AppRoute } from '../types/store';

interface NotFoundPageProps {
  onNavigate: (route: AppRoute) => void;
  onExploreCategories: () => void;
}

export function NotFoundPage({ onNavigate, onExploreCategories }: NotFoundPageProps) {
  return (
    <section
      aria-labelledby="not-found-title"
      className="min-h-[62vh] rounded-2xl ql-card-static px-6 py-14 sm:px-12 flex flex-col items-center justify-center text-center hero-grid-light dark:hero-grid-dark"
    >
      <div className="mb-5">
        <QubitLogo size="lg" showWordmark={false} />
      </div>

      <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
        Error 404
      </span>

      <h1
        id="not-found-title"
        className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white leading-[1.06]"
      >
        Page <span className="ql-editorial-italic">not found.</span>
      </h1>

      <p className="mt-3 max-w-md text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
        This link doesn&apos;t match any vault or tool inside QubitLab. Head back home or jump straight into a category.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="h-11 min-h-[44px] px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center gap-2 shadow-[0_0_20px_rgba(163,230,53,0.22)] cursor-pointer active:scale-[0.98] transition-all ql-focus"
        >
          <ArrowLeft strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={onExploreCategories}
          className="h-11 min-h-[44px] px-5 rounded-full border border-[#D4D4D8] dark:border-white/20 bg-white dark:bg-[#09090B] text-sm font-semibold text-[#09090B] dark:text-white hover:border-[#A3E635] inline-flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-colors ql-focus"
        >
          <Compass strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          <span>Browse Categories</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'code-lab' })}
          className="h-11 min-h-[44px] px-5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] text-sm font-medium text-[#52525B] dark:text-[#D4D4D8] hover:text-[#09090B] dark:hover:text-white inline-flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-colors ql-focus"
        >
          <TerminalSquare strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          <span>Open Code Lab</span>
        </button>
      </div>
    </section>
  );
}
