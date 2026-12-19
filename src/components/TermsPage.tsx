import { ArrowLeft, FileText } from 'lucide-react';
import type { AppRoute } from '../types/store';

interface TermsPageProps {
  onNavigate: (route: AppRoute) => void;
}

const SECTIONS = [
  {
    title: '1. Digital Product Access & One-Time License',
    body: 'Each QubitLab pack (coding notes, project packs, cheat books, SQL kits, and prompt packs) grants a personal, non-exclusive, one-time license for your own study, college submissions, interviews, and portfolio projects. Reselling, redistributing, or republishing full packs is not permitted.',
  },
  {
    title: '2. Transparent Pricing & Direct UPI Payments',
    body: 'All product prices are displayed upfront in INR (₹499–₹2,999 standard packs, with individual starter resources lower) with 0% gateway fee and no hidden charges. Valid referral codes (such as QUBIT15 and QUBIT10) are verified on the server before generating your locked UPI payment order.',
  },
  {
    title: '3. Refunds & Billing Issues',
    body: 'Because digital packs unlock immediately after confirmation, completed orders are generally non-refundable. Duplicate payments, unverified debits, or corrupted files are handled transparently under our Refund & Cancellation Policy. Contact support@qubitlab.in within 7 days.',
  },
  {
    title: '4. QubitAI Doubt Solver Usage',
    body: 'QubitAI is an educational assistant designed to explain concepts, code, and math problems step-by-step. Always verify important exam calculations, citations, or production code before relying on AI-generated outputs.',
  },
  {
    title: '5. Acceptable Use & Code Lab',
    body: 'Code Lab runs inside an isolated browser sandbox for learning HTML, CSS, JavaScript, and Python. Cybersecurity study guides inside QubitLab are strictly conceptual and defensive for authorized labs only. Do not use QubitLab to create malware, bypass authentication, or disrupt other services.',
  },
  {
    title: '6. Governing Law & Contact',
    body: 'We may update these terms as QubitLab evolves. These terms are governed by the laws of India. Reach us at support@qubitlab.in (Mon–Sat, 10:00 AM – 8:00 PM IST, India).',
  },
];

export function TermsPage({ onNavigate }: TermsPageProps) {
  return (
    <article className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Legal · Terms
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
            <FileText strokeWidth={1.65} className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            Terms of <span className="ql-editorial-italic">Service</span>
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
        <span>Related policies for your orders and privacy:</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'refund-policy' })}
            className="h-9 px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white font-semibold hover:border-[#A3E635] cursor-pointer transition-colors ql-focus"
          >
            Refund Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'privacy' })}
            className="h-9 px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white font-semibold hover:border-[#A3E635] cursor-pointer transition-colors ql-focus"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </article>
  );
}
