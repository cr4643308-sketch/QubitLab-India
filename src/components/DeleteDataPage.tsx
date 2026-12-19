import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import {
  clearAllLocalQubitLabData,
  deleteMyAccountData,
  getAuthHeaders,
} from '../utils/auth';
import type { AppRoute, UserProfile } from '../types/store';

interface DeleteDataPageProps {
  currentUser: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onAccountDeleted: () => void;
}

export function DeleteDataPage({
  currentUser,
  onNavigate,
  onAccountDeleted,
}: DeleteDataPageProps) {
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [requestEmail, setRequestEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDeleteLocalOnly = () => {
    setError(null);
    clearAllLocalQubitLabData();
    onAccountDeleted();
    setDoneMsg(
      'All local QubitLab data (saved theme, Code Lab drafts, study progress, and cached session) has been cleared from this browser.'
    );
    setConfirmChecked(false);
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmChecked) {
      setError('Please tick the confirmation box before proceeding.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (currentUser) {
        const res = await deleteMyAccountData();
        if (!res.ok) {
          setError(res.error || 'Could not delete your account data right now.');
          return;
        }
        onAccountDeleted();
        setDoneMsg(
          'Your QubitLab account, active session, and associated server records have been deleted, and local browser data has been cleared.'
        );
        setConfirmChecked(false);
      } else {
        const cleanEmail = requestEmail.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
          setError('Enter the valid email address linked to your account.');
          return;
        }
        const res = await fetch('/api/support', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            subject: 'Account & Data Deletion Request',
            message: `Verified data deletion request submitted from /account/delete-data for email: ${cleanEmail}. Please delete associated account records and confirm via email.`,
          }),
        });
        if (!res.ok) {
          setError('Could not submit deletion request right now. Please email support@qubitlab.in.');
          return;
        }
        clearAllLocalQubitLabData();
        onAccountDeleted();
        setRequestEmail('');
        setConfirmChecked(false);
        setDoneMsg(
          'Your account & data deletion request has been logged and your local browser data has been cleared. We respond within 48 hours.'
        );
      }
    } catch {
      setError('Network error. Please try again or email support@qubitlab.in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          Privacy · Data Rights
        </span>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'privacy' })}
          className="h-9 min-h-[36px] px-3.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] hover:border-[#A3E635] inline-flex items-center gap-1.5 cursor-pointer transition-colors ql-focus"
        >
          <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Privacy Policy</span>
        </button>
      </div>

      <header className="rounded-2xl p-6 sm:p-8 ql-card-static space-y-3">
        <div className="flex items-center gap-3">
          <span className="ql-squircle">
            <Trash2 strokeWidth={1.65} className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            Delete Account &amp; <span className="ql-editorial-italic">Data</span>
          </h1>
        </div>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          You have full control over your personal data. Delete your signed-in QubitLab account immediately, clear local browser storage, or submit a verified deletion request below.
        </p>
      </header>

      {doneMsg && (
        <div
          role="status"
          className="rounded-2xl p-5 border border-[#A3E635] bg-[#F7FEE7] dark:bg-[#A3E635]/12 flex items-start gap-3 text-sm text-[#09090B] dark:text-white"
        >
          <CheckCircle2 strokeWidth={2} className="h-5 w-5 text-[#3F6212] dark:text-[#A3E635] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{doneMsg}</span>
        </div>
      )}

      <form onSubmit={handleDeleteAccount} className="rounded-2xl p-6 ql-card-static space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
            {currentUser
              ? `Delete account @${currentUser.username}`
              : 'Request Account & Data Deletion'}
          </h2>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            {currentUser
              ? 'This permanently removes your active session, profile record, and local browser drafts from this device.'
              : 'Enter the email address associated with your account to submit a deletion request. You can also clear all local browser data immediately.'}
          </p>
        </div>

        {!currentUser && (
          <div>
            <label
              htmlFor="ql-delete-email"
              className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
            >
              Account Email Address
            </label>
            <input
              id="ql-delete-email"
              type="email"
              required
              maxLength={120}
              value={requestEmail}
              onChange={(e) => {
                setRequestEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="you@example.com"
              className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-sm text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] ql-focus"
            />
          </div>
        )}

        <label className="flex items-start gap-2.5 text-xs text-[#09090B] dark:text-[#D4D4D8] cursor-pointer">
          <input
            type="checkbox"
            checked={confirmChecked}
            onChange={(e) => {
              setConfirmChecked(e.target.checked);
              if (error) setError(null);
            }}
            className="mt-0.5 h-4 w-4 rounded border-[#71717A] accent-[#A3E635] ql-focus shrink-0"
          />
          <span>
            I understand this will clear my local QubitLab session and drafts, and cannot be undone once processed.
          </span>
        </label>

        {error && (
          <div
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
            disabled={submitting}
            className="h-11 px-5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:opacity-55 cursor-pointer transition-colors ql-focus"
          >
            {submitting ? (
              <QubitBouncingLoader size="sm" tone="white" label="Submitting deletion request" />
            ) : (
              <Trash2 strokeWidth={2} className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {currentUser ? 'Delete My Account & Data' : 'Submit Deletion Request'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDeleteLocalOnly}
            className="h-11 px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-xs font-semibold text-[#09090B] dark:text-white hover:border-[#A3E635] cursor-pointer transition-colors ql-focus"
          >
            Clear Browser Data Only
          </button>
        </div>
      </form>
    </article>
  );
}
