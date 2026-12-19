import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Crown,
  Gift,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NeonStatusPill } from './NeonStatusPill';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [billing, setBilling] = useState<'onetime' | 'bundle'>('onetime');

  const plans = [
    {
      name: 'Starter',
      tagline: 'Core revision notes and daily practice sheets.',
      price: billing === 'onetime' ? '₹499' : '₹399',
      oldPrice: billing === 'bundle' ? '₹499' : undefined,
      sublabel: billing === 'onetime' ? 'One-time payment' : 'Per track (3+ bundle)',
      highlighted: false,
      badge: 'Core Vault',
      icon: Layers,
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
      tagline: 'Structured packs built for college exams, vivas, and interview prep.',
      price: billing === 'onetime' ? '₹1,499' : '₹1,199',
      oldPrice: billing === 'bundle' ? '₹1,499' : undefined,
      sublabel: billing === 'onetime' ? 'One-time · 0% Gateway Fee' : 'Group / hostel pass',
      highlighted: true,
      badge: 'Recommended',
      icon: Sparkles,
      features: [
        'Short video + text walkthroughs',
        'All 15 categories (120+ resource packs)',
        'All-Subject QubitAI + 0ms Math Solver',
        'College project code, PPTs, and viva Q&As',
        '10%–15% friend referral discount',
        'Instant downloadable PNG, code & note packs',
      ],
    },
    {
      name: 'Ultimate Lab',
      tagline: 'Lifetime access for builders and heavy learners.',
      price: billing === 'onetime' ? '₹2,999' : '₹2,399',
      oldPrice: billing === 'bundle' ? '₹2,999' : undefined,
      sublabel: billing === 'onetime' ? 'One-time · Lifetime' : 'Team / club pass',
      highlighted: false,
      badge: 'Lifetime',
      icon: Crown,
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
        <div className="flex justify-center">
          <NeonStatusPill
            variant="done"
            label="One-time payment · No subscriptions"
            size="sm"
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white [text-wrap:balance]">
          Honest <span className="ql-editorial-italic">Student</span> Pricing
        </h1>

        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA]">
          Pay once, keep your unlocked packs. Exact final INR price — 0% Gateway Fee, No Hidden Charges.
        </p>

        {/* Segmented Billing Toggle */}
        <div className="pt-2 flex justify-center">
          <div className="inline-flex items-center p-1 rounded-full bg-[#F4F4F5] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.1]">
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
                  className={`relative px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'text-[#09090B] font-bold'
                      : 'text-[#52525B] hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pricing-toggle-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#A3E635]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
                    {option.label}
                    {option.id === 'bundle' && (
                      <span className="font-mono text-[10px] opacity-80">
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

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {plans.map((plan, idx) => {
          const Icon = plan.icon;
          return (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 26,
                delay: idx * 0.05,
              }}
              className={`group relative flex flex-col rounded-2xl overflow-hidden ql-card ${
                plan.highlighted
                  ? '!border-2 !border-[#A3E635] shadow-[0_8px_32px_rgba(163,230,53,0.12)] dark:shadow-[0_0_32px_rgba(163,230,53,0.12)]'
                  : ''
              }`}
            >
              {/* Card Header */}
              <div className="p-6 border-b border-[#E4E4E7] dark:border-white/[0.08]">
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="flex items-center gap-3">
                    <span className="ql-squircle group-hover:scale-[1.08]">
                      <Icon strokeWidth={1.6} className="h-5 w-5" />
                    </span>
                    <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#09090B] dark:text-white">
                      {plan.name}
                    </h2>
                  </div>
                  <NeonStatusPill
                    variant={plan.highlighted ? 'done' : 'archived'}
                    label={plan.badge}
                  />
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-4xl font-bold text-[#09090B] dark:text-white tabular-nums tracking-tight">
                    {plan.price}
                  </span>
                  {plan.oldPrice && (
                    <span className="font-mono text-sm line-through text-[#71717A] tabular-nums">
                      {plan.oldPrice}
                    </span>
                  )}
                </div>

                <div className="mt-2.5">
                  <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
                    {plan.sublabel}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  {plan.tagline}
                </p>
              </div>

              {/* Features & CTA */}
              <div className="flex-1 flex flex-col justify-between p-6 gap-8">
                <ul className="space-y-3">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[#09090B] dark:text-[#D4D4D8]"
                    >
                      <Check
                        strokeWidth={2.25}
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          plan.highlighted
                            ? 'text-[#3F6212] dark:text-[#A3E635]'
                            : 'text-[#52525B] dark:text-[#A1A1AA]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onSelectPlan(plan.name)}
                  className={`w-full h-11 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all ql-focus ${
                    plan.highlighted
                      ? 'bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] shadow-[0_0_20px_rgba(163,230,53,0.22)]'
                      : 'bg-white border border-[#D4D4D8] text-[#09090B] hover:border-[#A3E635] dark:bg-[#09090B] dark:border-white/20 dark:text-white dark:hover:border-[#A3E635]/60'
                  }`}
                >
                  <span>Get Started</span>
                  <ArrowRight
                    strokeWidth={2}
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* First 5 Free Launch Strip */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="rounded-2xl p-6 ql-card-static flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <span className="h-11 w-11 rounded-xl bg-[#A3E635] text-[#09090B] flex items-center justify-center shrink-0">
            <Gift strokeWidth={2} className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-sm sm:text-base font-bold text-[#09090B] dark:text-white">
              First 5 buyers on 1 Jan 2027 pay ₹0.
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
              Fast checkout across all major Indian UPI apps.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <ShieldCheck strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
          {upiApps.map((app) => (
            <span key={app} className="ql-micro-pill">
              {app}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
