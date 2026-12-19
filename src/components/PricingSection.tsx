import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Crown,
  Gift,
  Layers,
  Lock,
  Percent,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { NeonStatusPill } from './NeonStatusPill';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

interface PricingPlan {
  name: string;
  tagline: string;
  price: string;
  oldPrice?: string;
  sublabel: string;
  highlighted: boolean;
  kicker: string;
  icon: LucideIcon;
  features: string[];
  blobDelayA: string;
  blobDelayB: string;
  blobDelayC: string;
  blobLayout: 'starter' | 'pro' | 'ultimate';
}

interface LiquidPricingCardProps {
  plan: PricingPlan;
  index: number;
  onSelectPlan: (planName: string) => void;
}

const BLOB_LAYOUTS = {
  starter: {
    a: 'top-[-18%] left-[-14%] h-60 w-60 bg-[#ECFCCB] dark:bg-[#1A2E05]',
    b: 'bottom-[-16%] right-[-16%] h-64 w-64 bg-[#D4D4D8]/80 dark:bg-[#84CC16]/30',
    c: 'top-[38%] right-[8%] h-44 w-44 bg-[#BEF264]/70 dark:bg-[#A3E635]/20',
  },
  pro: {
    a: 'top-[-20%] right-[-12%] h-68 w-68 bg-[#BEF264]/90 dark:bg-[#A3E635]/38',
    b: 'bottom-[-18%] left-[-14%] h-68 w-68 bg-[#ECFCCB] dark:bg-[#84CC16]/32',
    c: 'top-[32%] left-[22%] h-52 w-52 bg-[#D4D4D8]/65 dark:bg-[#1A2E05]/95',
  },
  ultimate: {
    a: 'top-[-16%] left-[12%] h-64 w-64 bg-[#E4E4E7] dark:bg-[#142608]',
    b: 'bottom-[-20%] right-[-12%] h-68 w-68 bg-[#BEF264]/80 dark:bg-[#A3E635]/28',
    c: 'top-[42%] left-[-14%] h-48 w-48 bg-[#ECFCCB]/95 dark:bg-[#84CC16]/24',
  },
} as const;

function LiquidPricingCard({ plan, index, onSelectPlan }: LiquidPricingCardProps) {
  const Icon = plan.icon;
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const layout = BLOB_LAYOUTS[plan.blobLayout];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = surfaceRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--spot-x', `${x}px`);
    el.style.setProperty('--spot-y', `${y}px`);
    el.style.setProperty('--spot-op', '1');
  };

  const handlePointerLeave = () => {
    const el = surfaceRef.current;
    if (!el) return;
    el.style.setProperty('--spot-op', '0');
  };

  const innerCard = (
    <div
      ref={surfaceRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={`group relative flex flex-col flex-1 h-full overflow-hidden rounded-3xl ${
        plan.highlighted
          ? ''
          : 'border border-[#E4E4E7] dark:border-[#A3E635]/25'
      }`}
    >
      {/* Layer 1: Live Morphing Liquid Gradient Orbs (Pure CSS GPU Transforms, Strict 60-30-10) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#FAFAFA] dark:bg-[#09090B] transition-opacity duration-300 ${
          plan.highlighted
            ? 'opacity-95 group-hover:opacity-100'
            : 'opacity-85 group-hover:opacity-100'
        }`}
      >
        <div
          className={`absolute rounded-full blur-3xl ql-liquid-blob-a ${layout.a}`}
          style={{ animationDelay: plan.blobDelayA }}
        />
        <div
          className={`absolute rounded-full blur-3xl ql-liquid-blob-b ${layout.b}`}
          style={{ animationDelay: plan.blobDelayB }}
        />
        <div
          className={`absolute rounded-full blur-3xl ql-liquid-blob-c ${layout.c}`}
          style={{ animationDelay: plan.blobDelayC }}
        />
      </div>

      {/* Layer 2: Frosted Glass Surface (White Default Pearl / Dark Obsidian) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ql-pricing-card-surface"
      />

      {/* Layer 3: Pointer-Tracking Radial Lime Green Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ql-pricing-spotlight"
      />

      {/* Layer 4: Foreground Typography, Pricing & CTA */}
      <div className="relative z-10 flex flex-col flex-1 h-full p-6 sm:p-7">
        {/* Header */}
        <div className="space-y-5 pb-6 border-b border-[#09090B]/[0.08] dark:border-white/[0.1]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="ql-squircle bg-[#F7FEE7]/90 dark:bg-[#A3E635]/14 border-[#BEF264] dark:border-[#A3E635]/40 group-hover:scale-[1.08]">
                <Icon strokeWidth={1.7} className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] leading-none mb-1.5">
                  {plan.kicker}
                </p>
                <h2 className="font-serif text-[32px] sm:text-[36px] font-normal leading-none tracking-[-0.01em] text-[#09090B] dark:text-white truncate">
                  {plan.name}
                </h2>
              </div>
            </div>

            {plan.highlighted && (
              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#A3E635] text-[#09090B] text-[11px] font-bold tracking-[-0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_6px_16px_-6px_rgba(163,230,53,0.65)]">
                <Sparkles strokeWidth={2.2} className="h-3 w-3" aria-hidden="true" />
                <span>Most Popular</span>
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="font-mono text-4xl sm:text-[42px] font-bold leading-none text-[#09090B] dark:text-white tabular-nums tracking-tight">
                {plan.price}
              </span>
              {plan.oldPrice && (
                <span className="font-mono text-sm line-through text-[#71717A] tabular-nums">
                  {plan.oldPrice}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 font-mono text-[11.5px] font-semibold text-[#3F6212] dark:text-[#A3E635]">
              <span>{plan.sublabel}</span>
              <span aria-hidden="true" className="text-[#71717A] dark:text-white/30">
                ·
              </span>
              <span className="text-[#52525B] dark:text-[#D4D4D8] font-medium">
                0% Gateway Fee
              </span>
            </div>
          </div>

          <p className="font-sans text-sm text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
            {plan.tagline}
          </p>
        </div>

        {/* Features Checklist & Primary Pill CTA */}
        <div className="flex-1 flex flex-col justify-between pt-6 gap-7">
          <ul className="space-y-3 font-sans">
            {plan.features.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-2.5 text-sm text-[#09090B] dark:text-[#F4F4F5] leading-snug"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-4.5 w-4.5 rounded-full flex items-center justify-center shrink-0 ${
                    plan.highlighted
                      ? 'bg-[#A3E635] text-[#09090B]'
                      : 'bg-[#ECFCCB] dark:bg-[#A3E635]/18 text-[#3F6212] dark:text-[#A3E635] border border-[#BEF264] dark:border-[#A3E635]/35'
                  }`}
                >
                  <Check strokeWidth={2.75} className="h-3 w-3" />
                </span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onSelectPlan(plan.name)}
              className={`w-full h-12 min-h-[48px] px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.96] ql-btn-primary ql-focus whitespace-nowrap ${
                plan.highlighted
                  ? 'shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_10px_28px_-6px_rgba(163,230,53,0.65)]'
                  : ''
              }`}
            >
              <span>Get Started with {plan.name}</span>
              <ArrowRight
                strokeWidth={2.2}
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>

            <p className="text-center font-mono text-[10.5px] text-[#52525B] dark:text-[#A1A1AA]">
              Use <strong className="text-[#09090B] dark:text-[#A3E635]">QUBIT15</strong> for 15% off · Direct UPI
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 26,
        delay: index * 0.06,
      }}
      className={`flex flex-col h-full ${plan.highlighted ? 'lg:-my-2' : ''}`}
    >
      <div
        className={`flex flex-col flex-1 h-full ql-pricing-card-lift rounded-3xl ${
          plan.highlighted
            ? 'relative p-[1.5px] overflow-hidden shadow-[0_18px_46px_-18px_rgba(132,204,22,0.34)] dark:shadow-[0_20px_54px_-16px_rgba(163,230,53,0.3)]'
            : ''
        }`}
      >
        {plan.highlighted && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none ql-conic-glow-layer"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[1.5px] rounded-[22.5px] bg-[#FAFAFA] dark:bg-[#09090B]"
            />
          </>
        )}
        {plan.highlighted ? (
          <div className="relative z-10 flex flex-col flex-1 h-full rounded-[22.5px] overflow-hidden">
            {innerCard}
          </div>
        ) : (
          innerCard
        )}
      </div>
    </motion.div>
  );
}

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [billing, setBilling] = useState<'onetime' | 'bundle'>('onetime');

  const plans: PricingPlan[] = [
    {
      name: 'Starter',
      kicker: 'Core Vault',
      tagline: 'Core revision notes and daily practice sheets.',
      price: billing === 'onetime' ? '₹499' : '₹399',
      oldPrice: billing === 'bundle' ? '₹499' : undefined,
      sublabel: billing === 'onetime' ? 'One-time' : 'Per track (3+ bundle)',
      highlighted: false,
      icon: Layers,
      blobLayout: 'starter',
      blobDelayA: '0s',
      blobDelayB: '-3s',
      blobDelayC: '-1.5s',
      features: [
        'PDF notes across your selected tracks',
        'Clean Hinglish and English explanations',
        'Syntax cheat books for 6 languages',
        'Free browser Code Lab access',
        'Free 2027 edition updates',
      ],
    },
    {
      name: 'Pro Vault',
      kicker: 'Flagship Student Pack',
      tagline: 'Structured packs built for college exams, vivas, and interview prep.',
      price: billing === 'onetime' ? '₹1,499' : '₹1,199',
      oldPrice: billing === 'bundle' ? '₹1,499' : undefined,
      sublabel: billing === 'onetime' ? 'One-time' : 'Group / hostel pass',
      highlighted: true,
      icon: Sparkles,
      blobLayout: 'pro',
      blobDelayA: '-2s',
      blobDelayB: '-5s',
      blobDelayC: '-0.8s',
      features: [
        'Short video + text walkthroughs',
        'All 15 categories (120+ resource packs)',
        'All-Subject QubitAI + 0ms Math Solver',
        'College project code, PPTs, and viva Q&As',
        '10%–15% friend referral discount (QUBIT15)',
        'Instant downloadable PNG, code & note packs',
      ],
    },
    {
      name: 'Ultimate Lab',
      kicker: 'Lifetime Access',
      tagline: 'Lifetime access for builders and heavy learners.',
      price: billing === 'onetime' ? '₹2,999' : '₹2,399',
      oldPrice: billing === 'bundle' ? '₹2,999' : undefined,
      sublabel: billing === 'onetime' ? 'Lifetime' : 'Team / club pass',
      highlighted: false,
      icon: Crown,
      blobLayout: 'ultimate',
      blobDelayA: '-4s',
      blobDelayB: '-1.5s',
      blobDelayC: '-3.2s',
      features: [
        'Everything included in Pro Vault',
        'Priority support replies',
        'All future 2027 drops at ₹0',
        'Custom project starter templates',
        'Resume and GitHub checklist review',
        'Early access to new developer tools',
      ],
    },
  ];

  const upiApps = ['PhonePe', 'Paytm', 'GPay', 'BHIM UPI'];

  return (
    <div className="space-y-10 pb-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto pt-2 space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <NeonStatusPill
            variant="done"
            label="First 5 Customers = FREE (1 Jan 2027)"
            size="sm"
          />
          <NeonStatusPill
            variant="archived"
            label="0% Gateway Fee"
            size="sm"
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white [text-wrap:balance]">
          Honest <span className="ql-editorial-italic">Student</span> Pricing
        </h1>

        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA]">
          Pay once, keep your unlocked packs. Exact INR pricing from{' '}
          <span className="font-mono font-semibold text-[#09090B] dark:text-white tabular-nums">
            ₹499–₹2,999
          </span>{' '}
          with direct UPI checkout and zero hidden fees.
        </p>

        {/* Segmented Billing Toggle */}
        <div className="pt-2 flex justify-center">
          <div className="inline-flex items-center p-1 rounded-full bg-[#F4F4F5] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] shadow-sm">
            {(
              [
                { id: 'onetime', label: 'One-Time' },
                { id: 'bundle', label: 'Bundle Pass' },
              ] as const
            ).map((option) => {
              const active = billing === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setBilling(option.id)}
                  className={`relative px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ql-focus whitespace-nowrap ${
                    active
                      ? 'text-[#09090B] font-bold'
                      : 'text-[#52525B] hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pricing-toggle-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#A3E635] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
                    {option.label}
                    {option.id === 'bundle' && (
                      <span className="font-mono text-[10px] opacity-85">
                        -20%
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Liquid Gradient Glass Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch pt-2">
        {plans.map((plan, idx) => (
          <LiquidPricingCard
            key={plan.name}
            plan={plan}
            index={idx}
            onSelectPlan={onSelectPlan}
          />
        ))}
      </div>

      {/* Referral & Direct UPI Trust Strip */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="relative overflow-hidden rounded-3xl p-6 border border-[#E4E4E7] dark:border-[#A3E635]/20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full blur-3xl bg-[#BEF264]/65 dark:bg-[#A3E635]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ql-pricing-card-surface"
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <span className="h-11 w-11 rounded-2xl bg-[#A3E635] text-[#09090B] flex items-center justify-center shrink-0 shadow-[0_6px_18px_-6px_rgba(163,230,53,0.55)]">
              <Gift strokeWidth={2.1} className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm sm:text-base font-bold text-[#09090B] dark:text-white">
                First 5 buyers on 1 Jan 2027 pay ₹0 · Direct UPI Settlement
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                <span className="inline-flex items-center gap-1">
                  <Lock strokeWidth={1.9} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                  <span className="font-mono font-semibold text-[#09090B] dark:text-white">
                    9279225020@ibl
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span>Anti-Double-Payment locked</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Percent strokeWidth={1.9} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                  <span>
                    Code <strong className="font-mono text-[#3F6212] dark:text-[#A3E635]">QUBIT15</strong> (15% off)
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ShieldCheck
              strokeWidth={1.85}
              className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]"
              aria-hidden="true"
            />
            {upiApps.map((app) => (
              <span key={app} className="ql-micro-pill">
                {app}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
