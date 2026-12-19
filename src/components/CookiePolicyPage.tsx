import { useState } from 'react';
import { ArrowLeft, Check, Cookie, RotateCcw } from 'lucide-react';
import {
  clearStoredConsent,
  getStoredConsent,
  setStoredConsent,
  type ConsentChoice,
} from '../utils/consent';
import type { AppRoute } from '../types/store';

interface CookiePolicyPageProps {
  onNavigate: (route: AppRoute) => void;
}

const STORAGE_ITEMS = [
  {
    feature: 'Theme Preference',
    type: 'Essential · Browser Storage',
    purpose:
      'Remembers your preferred White or Dark visual theme between visits.',
  },
  {
    feature: 'Secure Login Session',
    type: 'Essential · Encrypted Cookie',
    purpose:
      'Keeps you safely signed in across visits using an encrypted session token.',
  },
  {
    feature: 'Profile Display Cache',
    type: 'Essential · Browser Storage',
    purpose:
      'Loads your Web Shown Name and username instantly without header flicker.',
  },
  {
    feature: 'Unlocked Vaults Access',
    type: 'Essential · Browser Storage',
    purpose:
      'Remembers your purchased packs for fast UI display (always verified server-side).',
  },
  {
    feature: 'Code Lab Workspace',
    type: 'Essential · Browser Storage',
    purpose:
      'Saves your editor font size, layout, and code drafts locally in your browser.',
  },
  {
    feature: 'Learning Progress Tracker',
    type: 'Essential · Browser Storage',
    purpose:
      'Saves your study checklist progress inside the 15 category vaults.',
  },
  {
    feature: 'Consent Preference',
    type: 'Essential · Browser Storage',
    purpose:
      'Remembers your Cookie, Privacy, and Terms acceptance so you aren’t asked again.',
  },
];

export function CookiePolicyPage({ onNavigate }: CookiePolicyPageProps) {
  const [choice, setChoice] = useState<ConsentChoice | null>(() =>
    getStoredConsent()
  );
  const [savedNote, setSavedNote] = useState(false);

  const handleUpdate = (next: ConsentChoice) => {
    setStoredConsent(next, true);
    setChoice(next);
    setSavedNote(true);
    window.setTimeout(() => setSavedNote(false), 2200);
  };

  return (
    <article className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Legal · Cookies &amp; Storage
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

      <header className="rounded-3xl p-6 sm:p-8 ql-card-static space-y-3">
        <div className="flex items-center gap-3">
          <span className="ql-squircle">
            <Cookie strokeWidth={1.65} className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            Cookie &amp; <span className="ql-editorial-italic">Storage</span> Policy
          </h1>
        </div>
        <p className="text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
          Last updated: December 2026 · Zero third-party ad trackers
        </p>
      </header>

      <section className="rounded-3xl p-6 ql-card-static space-y-3">
        <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
          1. Essential Cookies &amp; Browser Storage
        </h2>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          QubitLab uses minimal first-party browser storage and an encrypted session cookie so core features work smoothly without advertising trackers.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-[#E4E4E7] dark:border-white/[0.1]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F4F5] dark:bg-[#09090B] text-[#09090B] dark:text-white border-b border-[#E4E4E7] dark:border-white/[0.1]">
              <tr>
                <th className="py-3 px-4 font-semibold">Feature Name</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7] dark:divide-white/[0.08] text-[#52525B] dark:text-[#A1A1AA]">
              {STORAGE_ITEMS.map((item) => (
                <tr key={item.feature}>
                  <td className="py-3 px-4 font-semibold text-[#09090B] dark:text-white whitespace-nowrap align-top">
                    {item.feature}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap align-top">
                    {item.type}
                  </td>
                  <td className="py-3 px-4 leading-relaxed">{item.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-3xl p-6 ql-card-static space-y-2">
        <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
          2. Optional Analytics Cookies
        </h2>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          QubitLab does not load Google Analytics, Facebook Pixel, or third-party ad networks. Optional privacy-friendly pageview counts stay completely disabled unless configured at deployment and explicitly approved via &ldquo;Accept All&rdquo;.
        </p>
      </section>

      <section className="rounded-3xl p-6 ql-card-static space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
            3. Manage Your Preference
          </h2>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
            Current choice:{' '}
            <strong className="text-[#09090B] dark:text-white">
              {choice === 'accepted'
                ? 'Accept All (Essential + Optional)'
                : choice === 'essential'
                ? 'Essential Only'
                : 'Not set yet (Optional disabled)'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleUpdate('essential')}
            className={`h-10 px-4 rounded-full border text-xs font-semibold cursor-pointer transition-all ql-focus ${
              choice === 'essential'
                ? 'border-[#3F6212] dark:border-[#A3E635] bg-[#F7FEE7] dark:bg-[#A3E635]/15 text-[#09090B] dark:text-white'
                : 'border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-[#D4D4D8] hover:border-[#A3E635]'
            }`}
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleUpdate('accepted')}
            className="h-10 px-5 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer transition-all ql-focus"
          >
            Accept All
          </button>
          <button
            type="button"
            onClick={() => {
              clearStoredConsent();
              setChoice(null);
            }}
            className="h-10 px-4 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white hover:border-[#A3E635] inline-flex items-center gap-1.5 cursor-pointer transition-all ql-focus"
          >
            <RotateCcw strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Review Consent Gate</span>
          </button>
          {savedNote && (
            <span
              role="status"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F6212] dark:text-[#A3E635]"
            >
              <Check strokeWidth={2.4} className="h-3.5 w-3.5" aria-hidden="true" />
              Preference saved
            </span>
          )}
        </div>
      </section>
    </article>
  );
}
