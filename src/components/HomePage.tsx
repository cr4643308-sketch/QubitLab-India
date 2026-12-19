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
import type { AppRoute } from '../types/store';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onExploreCategories: () => void;
}

const HIGHLIGHTS = [
  {
    title: 'Notes, Text & Short Walkthroughs',
    description:
      'Skip 40-hour playlists. Learn with structured Hinglish and English notes, tight code walkthroughs, and printable revision sheets.',
    icon: BookOpenText,
    pills: ['Video', 'Text', 'PDF'],
    target: { page: 'category', categoryId: 'dsa-coding-interview-vault' } as AppRoute,
  },
  {
    title: 'All-Subject QubitAI Tutor',
    description:
      'Stuck on Maths, Physics, Biology, LeetCode, or React bugs? Ask in Hinglish or English with an instant 0ms Math Solver built right in.',
    icon: Cpu,
    pills: ['0ms Math', 'Live QubitAI'],
    target: { page: 'ai-solver' } as AppRoute,
  },
  {
    title: 'Browser Code Lab',
    description:
      'Edit and preview HTML, CSS, JS, and Python snippets straight in your browser. Zero installs, auto-saved locally.',
    icon: TerminalSquare,
    pills: ['Free Forever', 'Sandbox'],
    target: { page: 'code-lab' } as AppRoute,
  },
  {
    title: 'Honest Student Pricing',
    description:
      'Packs start at ₹499 and top out at ₹2,999. Buy once, keep forever. First 5 buyers on 1 Jan 2027 get full access for ₹0.',
    icon: BadgeIndianRupee,
    pills: ['₹499 – ₹2,999', 'One-Time'],
    target: { page: 'pricing' } as AppRoute,
  },
  {
    title: '15 Curated Tech Vaults',
    description:
      'From DSA interview prep and Cybersecurity labs to College Viva packs, SQL mastery, Python scripts, and free API projects.',
    icon: Layers,
    pills: ['15 Tracks', '120+ Packs'],
    action: 'explore' as const,
  },
  {
    title: 'Indian UPI & Real Support',
    description:
      'Pay quickly with PhonePe, Paytm, GPay, or any UPI app. Share a referral code with friends for 10%–15% off every pack.',
    icon: Headset,
    pills: ['UPI', '10%–15% Referral'],
    target: { page: 'support' } as AppRoute,
  },
];

export function HomePage({ onNavigate, onExploreCategories }: HomePageProps) {
  return (
    <div className="space-y-12 pb-8">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl ql-card-static px-6 py-16 sm:px-12 sm:py-24 hero-grid-light dark:hero-grid-dark">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full blur-3xl opacity-20 dark:opacity-15 bg-[#A3E635]"
        />

        <div className="relative max-w-3xl mx-auto text-center">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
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

          <h1 className="font-display text-[clamp(2.4rem,5.2vw,4.2rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#09090B] dark:text-white [text-wrap:balance]">
            Learn <span className="ql-editorial-italic">faster.</span> Skip the ₹30,000 course bloat.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] max-w-xl mx-auto leading-relaxed">
            Practical coding vaults, college project packs, and smart study tools built for Indian students — priced at{' '}
            <span className="font-mono font-semibold text-[#09090B] dark:text-white tabular-nums">
              ₹499–₹2,999
            </span>{' '}
            one-time.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={() => onNavigate({ page: 'pricing' })}
              className="h-12 px-7 rounded-full text-sm font-bold inline-flex items-center gap-2 cursor-pointer bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] shadow-[0_0_24px_rgba(163,230,53,0.25)] transition-colors ql-focus"
            >
              <span>Get Started</span>
              <ArrowRight strokeWidth={2.2} className="h-4 w-4" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={onExploreCategories}
              className="h-12 px-7 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer border border-[#D4D4D8] text-[#09090B] bg-white hover:border-[#A3E635] dark:bg-[#09090B] dark:border-white/20 dark:text-white dark:hover:border-[#A3E635]/60 transition-colors ql-focus"
            >
              <Compass strokeWidth={1.75} className="h-4 w-4" />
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
    </div>
  );
}
