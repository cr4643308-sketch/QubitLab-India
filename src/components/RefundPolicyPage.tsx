import { ArrowLeft, RefreshCcw } from 'lucide-react';
import type { AppRoute } from '../types/store';

interface RefundPolicyPageProps {
  onNavigate: (route: AppRoute) => void;
}

const SECTIONS = [
  {
    title: '1. Digital Product Access & Eligibility',
    body: 'All QubitLab study vaults, coding notes, project templates, SQL packs, and cheat books are digital products delivered immediately after payment confirmation. Because instant digital access cannot be returned once unlocked, completed orders are generally non-refundable after successful access or download.',
  },
  {
    title: '2. Duplicate Payments & Overcharges',
    body: 'If you are accidentally charged twice for the same pack (or deducted more than the order-locked INR amount shown at checkout), we refund 100% of the duplicate amount. Email support@qubitlab.in with your Order ID and 12-digit UPI UTR reference numbers for both transactions.',
  },
  {
    title: '3. Failed or Pending UPI Transactions',
    body: 'If money was debited from your bank account via PhonePe, Google Pay, Paytm, or BHIM UPI while your order remained pending or expired, our team checks the bank statement against your 12-digit UTR. Once verified, we either unlock your pack immediately or initiate a full refund.',
  },
  {
    title: '4. Resolution & Refund Timelines',
    body: 'Billing and duplicate-payment disputes reported within 7 days of the transaction are acknowledged within 1 business day (Mon–Sat, 10:00 AM – 8:00 PM IST). Approved refunds are returned to the original UPI source account within 3–5 business days, depending on your bank.',
  },
  {
    title: '5. Corrupted or Wrong Files',
    body: 'If a downloaded pack appears corrupted, incomplete, or mismatched with the product description, contact us within 7 days. We will provide a working replacement copy right away or issue a refund if the issue cannot be resolved.',
  },
  {
    title: '6. How to Contact Billing Support',
    body: 'Send your Order ID, account email or mobile number, and 12-digit UTR reference to support@qubitlab.in (Mon–Sat, 10:00 AM – 8:00 PM IST, India). Please never send your UPI PIN, ATM PIN, or OTP by email.',
  },
];

export function RefundPolicyPage({ onNavigate }: RefundPolicyPageProps) {
  return (
    <article className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Legal · Refunds
        </span>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="h-9 min-h-[36px] px-3.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] hover:border-[#A3E635] inline-flex items-center gap-1.5 cursor-pointer transition-colors ql-focus"
        >
          <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back Home</span>
        </button>
      </div>

      <header className="rounded-2xl p-6 sm:p-8 ql-card-static space-y-3">
        <div className="flex items-center gap-3">
          <span className="ql-squircle">
            <RefreshCcw strokeWidth={1.65} className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            Refund &amp; <span className="ql-editorial-italic">Cancellation</span> Policy
          </h1>
        </div>
        <p className="text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
          Last updated: December 2026 · Effective for 1 January 2027 Launch
        </p>
      </header>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <section key={section.title} className="rounded-2xl p-6 ql-card-static space-y-2">
            <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
              {section.title}
            </h2>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div className="rounded-2xl p-5 ql-card-static flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B] dark:text-[#A1A1AA]">
        <span>Need help with a UPI payment or duplicate debit?</span>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'support' })}
          className="h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] font-bold cursor-pointer transition-colors ql-focus"
        >
          Contact Support
        </button>
      </div>
    </article>
  );
}
