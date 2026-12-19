import { ArrowLeft, ShieldCheck, Trash2 } from 'lucide-react';
import type { AppRoute } from '../types/store';

interface PrivacyPageProps {
  onNavigate: (route: AppRoute) => void;
}

const SECTIONS = [
  {
    title: '1. Data We Collect (Strict Data Minimization)',
    body: 'QubitLab collects only what is strictly required to run your account and orders: your chosen Username, Display Name (Web Shown Name), Email or +91 Mobile Number for 6-digit OTP sign-in, and UPI Order ID / 12-digit UTR records when you purchase a pack. We do not ask for home addresses, date of birth, government IDs, or unnecessary personal details.',
  },
  {
    title: '2. Local Storage & Session Cookie',
    body: 'We store your Dark/White theme preference, Code Lab drafts, study checklist markers, and cookie preference in your browser localStorage. Your signed-in session token is stored strictly inside a server-signed HttpOnly cookie (ql_session) that page scripts cannot read and automatically expires after 30 days.',
  },
  {
    title: '3. Direct UPI Payments & Order Records',
    body: 'When you buy a pack through QubitLab Direct UPI, the server locks the exact INR product price (with 0% gateway fee and zero hidden charges) and stores your generated Order ID and submitted 12-digit UTR reference solely to verify payment and prevent duplicate charges.',
  },
  {
    title: '4. QubitAI Chat & Offline Math Engine',
    body: 'Basic math expressions are evaluated locally in your browser without leaving your device. General doubts sent to QubitAI are forwarded through our backend server to protect service credentials. Please avoid pasting passwords, OTPs, UPI PINs, or private personal IDs into chat.',
  },
  {
    title: '5. Essential Third-Party Services',
    body: 'QubitLab does not load ad networks, tracking pixels, or data-broker SDKs. Active essential infrastructure is limited to Google Fonts (typography), optional Gmail SMTP (delivering 6-digit login OTP emails), optional Fast2SMS (SMS OTP delivery when enabled), and optional AI model API calls for QubitAI.',
  },
  {
    title: '6. Age & Guardian Notice',
    body: 'During sign-up, users confirm they are 18 or older or using QubitLab with a parent or guardian’s consent. If a parent or guardian believes a minor registered without consent, email support@qubitlab.in for prompt removal.',
  },
  {
    title: '7. Your Rights & Data Deletion',
    body: 'You can clear your browser data, log out anytime, unsubscribe from non-transactional emails via the one-click link in email footers, or permanently delete your QubitLab account and server records using the Delete Account & Data page below.',
  },
];

export function PrivacyPage({ onNavigate }: PrivacyPageProps) {
  return (
    <article className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Legal · Privacy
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
            <ShieldCheck strokeWidth={1.65} className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            Privacy <span className="ql-editorial-italic">Policy</span>
          </h1>
        </div>
        <p className="text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
          Last updated: December 2026 · Effective for 1 January 2027 Launch · support@qubitlab.in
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
        <span>Want to remove your local storage or delete your account records?</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'cookie-policy' })}
            className="h-9 px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white font-semibold hover:border-[#A3E635] cursor-pointer transition-colors ql-focus"
          >
            Cookie Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'delete-data' })}
            className="h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ql-focus"
          >
            <Trash2 strokeWidth={2} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete My Data</span>
          </button>
        </div>
      </div>
    </article>
  );
}
