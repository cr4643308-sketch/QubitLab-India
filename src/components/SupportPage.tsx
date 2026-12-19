import { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Check, Clock, Copy, Headset, Mail, MapPin, Percent, ShieldCheck } from 'lucide-react';
import { NeonStatusPill } from './NeonStatusPill';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import { getAuthHeaders } from '../utils/auth';
import { sanitizeTextInput } from '../utils/sanitize';

import type { AppRoute } from '../types/store';

interface SupportPageProps {
  activeUser: string | null;
  onNavigate?: (route: AppRoute) => void;
}

export function SupportPage({ activeUser, onNavigate }: SupportPageProps) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const referralCode = activeUser
    ? `QUBIT-${activeUser.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'DEV27'}`
    : 'QUBIT15';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSent(false);

    const cleanSubject = sanitizeTextInput(subject, 140, false);
    const cleanMessage = sanitizeTextInput(message, 2000, true);
    if (cleanSubject.length < 3 || cleanMessage.length < 10) {
      setError('Please enter a subject (3+ chars) and message (10+ chars).');
      return;
    }
    if (!consentChecked) {
      setError('Please agree to the Privacy Policy before sending your message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ subject: cleanSubject, message: cleanMessage }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send message right now.');
        return;
      }
      setSent(true);
      setSubject('');
      setMessage('');
      setConsentChecked(false);
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-2.5">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Support &amp; Referrals
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white">
          Need <span className="ql-editorial-italic">help</span> with a pack?
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          Questions about UPI checkout, college viva files, or referral discounts — write to us directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Support Form */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="lg:col-span-7 rounded-2xl p-6 ql-card-static"
        >
          <div className="flex items-center gap-3 mb-6">
            <span className="ql-squircle">
              <Headset strokeWidth={1.6} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                Send a message
              </h2>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Typical reply time under 2 hours.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="ql-support-topic"
                className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
              >
                Subject
              </label>
              <input
                id="ql-support-topic"
                type="text"
                maxLength={140}
                required
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error && subject.trim().length < 3)}
                aria-describedby={error ? 'ql-support-error' : undefined}
                placeholder="UPI payment, viva pack, or referral question"
                className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="ql-support-msg"
                className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
              >
                Message
              </label>
              <textarea
                id="ql-support-msg"
                rows={4}
                maxLength={2000}
                required
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error && message.trim().length < 10)}
                aria-describedby={error ? 'ql-support-error' : undefined}
                placeholder="Tell us what you are stuck on..."
                className="w-full p-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] transition-colors resize-none"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#52525B] dark:text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => {
                  setConsentChecked(e.target.checked);
                  if (error) setError(null);
                }}
                className="mt-0.5 h-4 w-4 rounded border-[#71717A] accent-[#A3E635] ql-focus shrink-0"
              />
              <span className="leading-snug">
                I agree to the{' '}
                <a
                  href="#/privacy"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate({ page: 'privacy' });
                    }
                  }}
                  className="underline font-semibold text-[#3F6212] dark:text-[#A3E635] ql-focus rounded-sm"
                >
                  Privacy Policy
                </a>{' '}
                so QubitLab can respond to my inquiry.
              </span>
            </label>

            {error && (
              <div
                id="ql-support-error"
                role="alert"
                className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09090B] border border-red-500/40 text-xs text-[#09090B] dark:text-white"
              >
                <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting || !consentChecked}
                className="h-11 px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition-all ql-focus"
              >
                {submitting && <QubitBouncingLoader size="sm" tone="dark" label="Sending message" />}
                <span>Send Message</span>
              </button>

              {sent && (
                <span role="status" className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
                  Received — we reply during support hours
                </span>
              )}
            </div>
          </form>
        </motion.section>

        {/* Referral & UPI Info */}
        <aside className="lg:col-span-5 space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.05 }}
            className="group rounded-2xl p-6 ql-card space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ql-squircle group-hover:scale-[1.08]">
                <Percent strokeWidth={1.65} className="h-5 w-5" />
              </span>
              <NeonStatusPill variant="done" label="10%–15% OFF" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                Referral Code
              </h3>
              <p className="mt-1 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Share with classmates or siblings. Works immediately inside the UPI checkout modal.
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] p-3.5 flex items-center justify-between gap-3">
              <span className="font-mono text-base font-bold text-[#09090B] dark:text-[#A3E635]">
                {referralCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(referralCode);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer active:scale-[0.96] transition-all"
              >
                {copied ? (
                  <Check strokeWidth={2.2} className="h-3.5 w-3.5" />
                ) : (
                  <Copy strokeWidth={2} className="h-3.5 w-3.5" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.1 }}
            className="rounded-2xl p-6 ql-card-static space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#09090B] dark:text-white">
              <ShieldCheck strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
              <span>Accepted UPI Apps</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {['PhonePe', 'Paytm', 'GPay', 'BHIM UPI'].map((app) => (
                <span key={app} className="ql-micro-pill">
                  {app}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.14 }}
            className="rounded-2xl p-6 ql-card-static space-y-3"
          >
            <h3 className="font-display text-base font-bold text-[#09090B] dark:text-white">
              Business &amp; Contact Details
            </h3>
            <ul className="space-y-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <li className="flex items-center gap-2.5">
                <Mail strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
                <a
                  href="mailto:support@qubitlab.in"
                  className="font-medium text-[#09090B] dark:text-white hover:text-[#3F6212] dark:hover:text-[#A3E635] underline transition-colors ql-focus rounded-sm"
                >
                  support@qubitlab.in
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
                <span>Mon–Sat, 10:00 AM – 8:00 PM IST</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
                <span>QubitLab · Digital Learning &amp; Developer Resources, India</span>
              </li>
            </ul>
          </motion.div>
        </aside>
      </div>
    </div>
  );
}
