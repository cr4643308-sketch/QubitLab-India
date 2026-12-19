import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import { COMMON_API_HEADERS, getAuthHeaders } from '../utils/auth';
import { formatINR } from '../data/products';
import type { UpiAccountConfig, UpiOrder } from '../types/store';

interface AdminStats {
  totalRevenue: number;
  pendingCount: number;
  verifiedCount: number;
  activeUpiId: string;
}

export function AdminPaymentsPage() {
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [stats, setStats] = useState<AdminStats>({
    totalRevenue: 0,
    pendingCount: 0,
    verifiedCount: 0,
    activeUpiId: '9279225020@ibl',
  });
  const [orders, setOrders] = useState<UpiOrder[]>([]);
  const [upiAccounts, setUpiAccounts] = useState<UpiAccountConfig[]>([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newUpiId, setNewUpiId] = useState('');
  const [newUpiLabel, setNewUpiLabel] = useState('');
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setDashboardError(null);
    try {
      const res = await fetch('/api/admin/payments', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setDashboardError('Could not load payments queue.');
        return;
      }
      const data = (await res.json()) as {
        stats: AdminStats;
        orders: UpiOrder[];
        upiAccounts: UpiAccountConfig[];
        webhookUrl: string;
      };
      setStats(data.stats);
      setOrders(data.orders);
      setUpiAccounts(data.upiAccounts);
      setWebhookUrl(data.webhookUrl);
    } catch {
      setDashboardError('Network error while refreshing dashboard.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/status', { credentials: 'include' });
        const data = (await res.json()) as { configured: boolean; authenticated: boolean };
        setConfigured(data.configured);
        setAuthenticated(data.authenticated);
        if (data.authenticated) {
          await loadDashboard();
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [loadDashboard]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingAuth) return;
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: COMMON_API_HEADERS,
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || 'Verification failed.');
        return;
      }
      setPasscode('');
      setConfigured(true);
      setAuthenticated(true);
      await loadDashboard();
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleOrderAction = async (orderId: string, action: 'approve' | 'reject') => {
    setActionBusyId(orderId);
    setDashboardError(null);
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(orderId)}/action`, {
        method: 'POST',
        credentials: 'include',
        headers: COMMON_API_HEADERS,
        body: JSON.stringify({ action }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setDashboardError(data.error || 'Could not update order.');
        return;
      }
      await loadDashboard();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleAccount = async (acc: UpiAccountConfig) => {
    setDashboardError(null);
    const res = await fetch('/api/admin/upi-accounts/toggle', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify({ id: acc.id, active: !acc.active }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      upiAccounts?: UpiAccountConfig[];
    };
    if (!res.ok) {
      setDashboardError(data.error || 'Could not toggle UPI ID.');
      return;
    }
    if (data.upiAccounts) setUpiAccounts(data.upiAccounts);
    await loadDashboard();
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDashboardError(null);
    const res = await fetch('/api/admin/upi-accounts/add', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify({ upiId: newUpiId.trim(), label: newUpiLabel.trim() }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      upiAccounts?: UpiAccountConfig[];
    };
    if (!res.ok) {
      setDashboardError(data.error || 'Could not add backup UPI ID.');
      return;
    }
    setNewUpiId('');
    setNewUpiLabel('');
    if (data.upiAccounts) setUpiAccounts(data.upiAccounts);
  };

  const handleRevealSecret = async () => {
    const res = await fetch('/api/admin/webhook-secret', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
    });
    if (!res.ok) return;
    const data = (await res.json()) as { secret: string };
    setWebhookSecret(data.secret);
  };

  const copyValue = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleAdminLogout = async () => {
    await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    setAuthenticated(false);
    setWebhookSecret(null);
  };

  if (loading) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center">
        <QubitBouncingLoader size="lg" tone="lime" label="Loading payments dashboard" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-8">
        <div className="w-full max-w-md rounded-2xl p-6 sm:p-8 ql-card-static space-y-5">
          <div className="text-center space-y-2">
            <span className="mx-auto h-12 w-12 rounded-2xl bg-[#A3E635]/15 border border-[#A3E635]/40 text-[#3F6212] dark:text-[#A3E635] flex items-center justify-center">
              <KeyRound strokeWidth={1.8} className="h-6 w-6" />
            </span>
            <h1 className="font-display text-2xl font-bold text-[#09090B] dark:text-white">
              {configured ? 'Admin Payments Gate' : 'Claim Admin Passcode'}
            </h1>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {configured
                ? 'Enter your admin passcode to verify UTR payments and manage UPI rotation.'
                : 'First-run setup: choose a strong passcode (6+ chars) to lock the Payments Dashboard. Override anytime via ADMIN_PASSCODE.'}
            </p>
          </div>

          <form onSubmit={handleAdminAuth} className="space-y-3.5">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={configured ? 'Admin passcode' : 'Create new admin passcode'}
              required
              minLength={6}
              className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-sm text-[#09090B] dark:text-white focus:outline-none focus:border-[#A3E635]"
            />

            {authError && (
              <div role="alert" className="flex items-start gap-2 px-3 py-2 rounded-xl border border-red-500/40 text-xs text-red-500">
                <AlertCircle strokeWidth={1.8} className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full h-11 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {submittingAuth && <QubitBouncingLoader size="sm" tone="dark" label="Unlocking dashboard" />}
              <span>{configured ? 'Unlock Dashboard' : 'Set Passcode & Open'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
            Admin Console
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white">
            UPI Payment <span className="ql-editorial-italic">Gateway</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            className="h-9 px-3.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-white inline-flex items-center gap-1.5 cursor-pointer hover:border-[#A3E635]"
          >
            <RefreshCw strokeWidth={1.8} className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="h-9 px-3.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] inline-flex items-center gap-1.5 cursor-pointer hover:text-red-500"
          >
            <LogOut strokeWidth={1.8} className="h-3.5 w-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {dashboardError && (
        <div role="alert" className="rounded-xl p-3 border border-red-500/40 bg-red-500/5 text-xs text-red-500 flex items-center gap-2">
          <AlertCircle strokeWidth={1.8} className="h-4 w-4 shrink-0" />
          <span>{dashboardError}</span>
        </div>
      )}

      {/* Live Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl p-5 ql-card-static">
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Total Verified Revenue</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#09090B] dark:text-[#A3E635] tabular-nums">
            {formatINR(stats.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl p-5 ql-card-static">
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Pending Verifications</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#09090B] dark:text-white tabular-nums">
            {stats.pendingCount}
          </p>
        </div>
        <div className="rounded-2xl p-5 ql-card-static">
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Verified Orders</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#09090B] dark:text-white tabular-nums">
            {stats.verifiedCount}
          </p>
        </div>
        <div className="rounded-2xl p-5 ql-card-static">
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Active Primary UPI ID</span>
          <p className="mt-2 font-mono text-sm font-bold text-[#3F6212] dark:text-[#A3E635] truncate">
            {stats.activeUpiId}
          </p>
        </div>
      </div>

      {/* Orders & UTR Queue Table */}
      <section className="rounded-2xl ql-card-static overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
            Orders &amp; UTR Queue
          </h2>
          <span className="font-mono text-xs text-[#71717A] tabular-nums">
            {orders.length} total
          </span>
        </div>

        <div className="overflow-x-auto">
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
              No UPI orders created yet. Once a student clicks Buy Now and submits a 12-digit UTR, it will appear here instantly.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAFA] dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-white/[0.08] text-[#52525B] dark:text-[#A1A1AA] font-mono uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Product &amp; User</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">12-Digit UTR</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-white/[0.06]">
                {orders.map((order) => (
                  <tr key={order.orderId} className="hover:bg-[#FAFAFA] dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#09090B] dark:text-white whitespace-nowrap">
                      {order.orderId}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#09090B] dark:text-white">{order.productTitle}</p>
                      <p className="text-[11px] text-[#71717A] font-mono">
                        {order.webShownName} (@{order.username})
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#09090B] dark:text-white whitespace-nowrap">
                      {formatINR(order.lockedAmount)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#3F6212] dark:text-[#A3E635] whitespace-nowrap">
                      {order.utr || '—'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {order.status === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] font-mono text-[10px] font-bold">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : order.status === 'PENDING_VERIFICATION' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 text-[#3F6212] dark:text-[#A3E635] font-mono text-[10px] font-bold">
                          <Clock className="h-3 w-3" /> Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.14] text-[#71717A] font-mono text-[10px]">
                          {order.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {order.status === 'PENDING_VERIFICATION' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={actionBusyId === order.orderId}
                            onClick={() => handleOrderAction(order.orderId, 'approve')}
                            className="h-8 px-3 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            Approve &amp; Unlock
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === order.orderId}
                            onClick={() => handleOrderAction(order.orderId, 'reject')}
                            className="h-8 px-3 rounded-full border border-red-500/40 text-red-500 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono text-[#71717A]">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* UPI Rotation Manager + Webhook Config */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl p-5 ql-card-static space-y-4">
          <div className="flex items-center gap-2">
            <Wallet strokeWidth={1.8} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" />
            <h2 className="font-display text-base font-bold text-[#09090B] dark:text-white">
              UPI Rotation Manager
            </h2>
          </div>

          <div className="space-y-2">
            {upiAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08]"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#09090B] dark:text-white truncate">
                    {acc.upiId}
                  </p>
                  <p className="text-[11px] text-[#71717A]">{acc.label}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAccount(acc)}
                  className={`h-7 px-3 rounded-full text-[11px] font-bold cursor-pointer shrink-0 transition-colors ${
                    acc.active
                      ? 'bg-[#A3E635] text-[#09090B]'
                      : 'border border-[#D4D4D8] dark:border-white/20 text-[#71717A]'
                  }`}
                >
                  {acc.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAccount} className="pt-2 border-t border-[#E4E4E7] dark:border-white/[0.08] flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newUpiId}
              onChange={(e) => setNewUpiId(e.target.value)}
              placeholder="backup@okaxis"
              required
              className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] font-mono text-xs text-[#09090B] dark:text-white"
            />
            <input
              type="text"
              value={newUpiLabel}
              onChange={(e) => setNewUpiLabel(e.target.value)}
              placeholder="Backup Bank"
              required
              className="sm:w-32 h-9 px-3 rounded-lg bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-xs text-[#09090B] dark:text-white"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg bg-[#09090B] dark:bg-white text-white dark:text-[#09090B] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </section>

        <section className="rounded-2xl p-5 ql-card-static space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck strokeWidth={1.8} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" />
            <h2 className="font-display text-base font-bold text-[#09090B] dark:text-white">
              Auto-Verification Webhook
            </h2>
          </div>

          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Connect an Android SMS-forwarder or UPI listener to POST signed JSON payloads matching <code className="font-mono">orderId</code>, <code className="font-mono">amount</code>, and <code className="font-mono">utr</code> with header <code className="font-mono">X-QubitLab-Signature</code> (HMAC-SHA256).
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between gap-2">
              <span className="font-mono truncate text-[#09090B] dark:text-white">{webhookUrl}</span>
              <button
                type="button"
                onClick={() => copyValue('url', webhookUrl)}
                className="h-7 px-2.5 rounded-full bg-[#A3E635] text-[#09090B] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'url' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === 'url' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between gap-2">
              <span className="font-mono truncate text-[#09090B] dark:text-white">
                {webhookSecret ? webhookSecret : '••••••••••••••••••••••••'}
              </span>
              {webhookSecret ? (
                <button
                  type="button"
                  onClick={() => copyValue('secret', webhookSecret)}
                  className="h-7 px-2.5 rounded-full bg-[#A3E635] text-[#09090B] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === 'secret' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedKey === 'secret' ? 'Copied' : 'Copy'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRevealSecret}
                  className="h-7 px-2.5 rounded-full border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Eye className="h-3 w-3" />
                  <span>Reveal</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
