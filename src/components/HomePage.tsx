import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BadgeIndianRupee,
  BookOpenText,
  Compass,
  Cpu,
  Headset,
  Layers,
  Percent,
  TerminalSquare,
} from 'lucide-react';
import { NeonStatusPill } from './NeonStatusPill';
import { QubitFloatingLogoStage } from './QubitFloatingLogoStage';
import { StickyMobileCta } from './StickyMobileCta';
import type { AppRoute, ThemeMode } from '../types/store';

interface HomePageProps {
  theme: ThemeMode;
  onNavigate: (route: AppRoute) => void;
  onExploreCategories: () => void;
}

const HIGHLIGHTS = [
  {
    title: 'Tactical Engineering Dossiers',
    description:
      'Bypass 40-hour legacy playlists. Master core architectures through high-signal technical dossiers, modular code walkthroughs, and precision-engineered revision blueprints.',
    icon: BookOpenText,
    pills: ['Video', 'LaTeX/PDF', 'Praxis'],
    target: { page: 'category', categoryId: 'dsa-coding-interview-vault' } as AppRoute,
  },
  {
    title: 'QubitAI Heuristic Engine',
    description:
      'Step-by-step explanations across Mathematics, Sciences, DSA, and Full-Stack systems. Built with an instant offline math solver and multilingual support.',
    icon: Cpu,
    pills: ['Offline Math', 'Neural Core'],
    target: { page: 'ai-solver' } as AppRoute,
  },
  {
    title: 'Ephemeral Cloud Sandbox',
    description:
      'Compile, execute, and iterate on HTML, CSS, JavaScript, and Python directly inside an isolated browser runtime—featuring local state persistence and customizable IDE telemetry.',
    icon: TerminalSquare,
    pills: ['Zero-Install', 'Live Runtime'],
    target: { page: 'code-lab' } as AppRoute,
  },
  {
    title: 'Asymmetric Value Architecture',
    description:
      'Practical study packs without heavy subscription fees. One-time licensing from ₹499–₹2,999 with 0% gateway fee—and complimentary access for the first 5 buyers on 1 Jan 2027.',
    icon: BadgeIndianRupee,
    pills: ['₹499–₹2,999', '0% Fee'],
    target: { page: 'pricing' } as AppRoute,
  },
  {
    title: '15 Sovereign Tech Ateliers',
    description:
      'From algorithmic interview vaults and offensive cybersecurity labs to production-ready SQL schemas, Python automation scripts, and full-stack API architectures.',
    icon: Layers,
    pills: ['15 Tracks', '120+ Modules'],
    action: 'explore' as const,
  },
  {
    title: 'Instant UPI Rails & Human Support',
    description:
      'Direct settlement via PhonePe, Paytm, GPay, and native Indian UPI rails with 0% gateway fee, backed by human support (Mon–Sat, 10 AM – 8 PM IST). Peer referrals apply 10%–15% off.',
    icon: Headset,
    pills: ['UPI Native', '10–15% Off'],
    target: { page: 'support' } as AppRoute,
  },
];

export function HomePage({ theme, onNavigate, onExploreCategories }: HomePageProps) {
  const heroCtaRef = useRef<HTMLDivElement | null>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  useEffect(() => {
    const el = heroCtaRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show sticky mobile CTA only once hero CTA buttons scroll above the viewport
        setShowStickyCta(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-12 pb-20 md:pb-8">
      {/* Editorial Hero — tuned so primary CTAs sit above the fold on 390px mobile & 1440px desktop */}
      <section className="relative overflow-hidden rounded-2xl ql-card-static px-5 py-7 sm:px-12 sm:py-14 hero-grid-light dark:hero-grid-dark">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full blur-3xl opacity-20 dark:opacity-15 bg-[#A3E635]"
        />

        <div className="relative max-w-3xl mx-auto text-center">
          <div className="mb-1 sm:mb-3 scale-[0.9] sm:scale-100 origin-center">
            <QubitFloatingLogoStage theme={theme} />
          </div>

          <div className="mb-3 sm:mb-5 flex flex-wrap items-center justify-center gap-2">
            <NeonStatusPill
              variant="done"
              label="Launching 1 Jan 2027"
              size="sm"
            />
            <NeonStatusPill
              variant="review"
              label="First 5 Customers = FREE"
              size="sm"
            />
          </div>

          <h1 className="font-display text-[clamp(2rem,5.2vw,4.2rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#09090B] dark:text-white [text-wrap:balance]">
            Learn <span className="ql-editorial-italic">faster.</span> Skip the ₹30,000 course bloat.
          </h1>

          <p className="mt-3.5 sm:mt-6 text-sm sm:text-lg text-[#52525B] dark:text-[#A1A1AA] max-w-xl mx-auto leading-relaxed">
            Practical coding vaults, college project packs, and smart study tools built for Indian students — priced at{' '}
            <span className="font-mono font-semibold text-[#09090B] dark:text-white tabular-nums">
              ₹499–₹2,999
            </span>{' '}
            one-time.
          </p>

          <div ref={heroCtaRef} className="mt-6 sm:mt-9 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={() => onNavigate({ page: 'pricing' })}
              className="h-12 min-h-[44px] px-6 sm:px-7 rounded-full text-sm font-bold inline-flex items-center gap-2 cursor-pointer bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] shadow-[0_0_24px_rgba(163,230,53,0.25)] transition-colors ql-focus"
            >
              <span>Get Started</span>
              <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={onExploreCategories}
              className="h-12 min-h-[44px] px-5 sm:px-7 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer border border-[#D4D4D8] text-[#09090B] bg-white hover:border-[#A3E635] dark:bg-[#09090B] dark:border-white/20 dark:text-white dark:hover:border-[#A3E635]/60 transition-colors ql-focus"
            >
              <Compass strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>Browse 15 Categories</span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* Balanced 6-Card Editorial Grid (Zero gaps on mobile, md 2-col, lg 3-col) */}
      <section aria-label="What is inside QubitLab" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white">
              What you <span className="ql-editorial-italic">actually get.</span>
            </h2>
            <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
              Straightforward tools and study packs built around real exams, vivas, and placements.
            </p>
          </div>
          <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
            10%–15% Referral OFF
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {HIGHLIGHTS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.title}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 26,
                  delay: (idx % 3) * 0.05,
                }}
                whileTap={{ scale: 0.985 }}
                onClick={() =>
                  card.action === 'explore'
                    ? onExploreCategories()
                    : onNavigate(card.target)
                }
                className="group text-left rounded-2xl p-6 ql-card flex flex-col justify-between gap-7 cursor-pointer ql-focus"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="ql-squircle group-hover:scale-[1.08]">
                      <Icon strokeWidth={1.6} className="h-5 w-5" />
                    </span>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {card.pills.map((pill) => (
                        <span key={pill} className="ql-micro-pill">
                          {pill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#09090B] dark:text-white leading-snug">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#09090B] dark:text-white group-hover:text-[#3F6212] dark:group-hover:text-[#A3E635] transition-colors">
                  <span>Open</span>
                  <ArrowRight
                    strokeWidth={1.85}
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Quiet Referral Strip */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="rounded-2xl p-6 ql-card-static flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5">
          <span className="h-11 w-11 rounded-xl bg-[#A3E635] text-[#09090B] flex items-center justify-center shrink-0">
            <Percent strokeWidth={2.2} className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-[#09090B] dark:text-white">
              Split costs with your hostel or classmates.
            </h3>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
              Apply code <span className="font-mono font-semibold text-[#09090B] dark:text-[#A3E635]">QUBIT15</span> at checkout for an instant 15% discount on any pack.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'support' })}
          className="h-10 px-5 rounded-full border border-[#D4D4D8] dark:border-white/20 text-xs font-semibold text-[#09090B] dark:text-white hover:border-[#A3E635] transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98] ql-focus"
        >
          Get referral code
        </button>
      </motion.section>

      {/* Mobile-only Sticky Bottom CTA shown after scrolling past Hero */}
      <StickyMobileCta
        visible={showStickyCta}
        onNavigate={onNavigate}
        onExploreCategories={onExploreCategories}
      />
    </div>
  );
}
