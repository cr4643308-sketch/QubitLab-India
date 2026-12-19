import { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, Download, Share2 } from 'lucide-react';
import { formatINR } from '../data/products';
import { buildTrialFilename } from '../utils/generateTrialImage';
import type { AppRoute, DownloadTask, ThankYouData } from '../types/store';

interface ThankYouPageProps {
  data: ThankYouData | null;
  activeUser: string | null;
  onNavigate: (route: AppRoute) => void;
  onTriggerDownload: (task: DownloadTask) => void;
}

export function ThankYouPage({
  data,
  activeUser,
  onNavigate,
  onTriggerDownload,
}: ThankYouPageProps) {
  const [copied, setCopied] = useState(false);

  const referralCode =
    data?.referralCode ||
    (activeUser
      ? `QUBIT-${activeUser.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'DEV27'}`
      : 'QUBIT15');

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const title = data?.title ?? 'You are all set!';
  const subtitle =
    data?.subtitle ??
    'Thanks for joining QubitLab. Explore all 15 vaults, run code in the browser sandbox, or ask QubitAI any doubt.';

  return (
    <section
      aria-labelledby="thank-you-title"
      className="max-w-2xl mx-auto rounded-2xl ql-card-static p-6 sm:p-10 text-center space-y-6"
    >
      <div className="mx-auto h-16 w-16 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center shadow-[0_0_28px_rgba(163,230,53,0.3)]">
        <CheckCircle2 strokeWidth={2.2} className="h-9 w-9" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
          {data?.kind === 'purchase' ? 'Order Confirmed' : 'Account Created'}
        </span>
        <h1
          id="thank-you-title"
          className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#09090B] dark:text-white leading-[1.08]"
        >
          {title}
        </h1>
        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-lg mx-auto leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Summary Card */}
      <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] p-5 text-left space-y-3 text-sm">
        {data?.kind === 'purchase' && data.product ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#52525B] dark:text-[#A1A1AA]">Pack</span>
              <span className="font-semibold text-[#09090B] dark:text-white text-right">
                {data.product.title}
              </span>
            </div>
            {data.categoryName && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#52525B] dark:text-[#A1A1AA]">Category</span>
                <span className="font-mono text-xs text-[#09090B] dark:text-[#D4D4D8]">
                  {data.categoryName}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#52525B] dark:text-[#A1A1AA]">Payment</span>
              <span className="font-mono text-xs text-[#09090B] dark:text-[#D4D4D8]">
                {data.paymentMethodLabel || 'Direct UPI'}
              </span>
            </div>
            {data.orderId && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#52525B] dark:text-[#A1A1AA]">Order ID</span>
                <span className="font-mono text-xs font-bold text-[#09090B] dark:text-white">
                  {data.orderId}
                </span>
              </div>
            )}
            {data.utr && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#52525B] dark:text-[#A1A1AA]">UTR Ref</span>
                <span className="font-mono text-xs font-bold text-[#3F6212] dark:text-[#A3E635]">
                  {data.utr}
                </span>
              </div>
            )}
            <div className="pt-3 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between">
              <span className="font-semibold text-[#09090B] dark:text-white">Total Paid</span>
              <span className="font-mono text-lg font-bold text-[#3F6212] dark:text-[#A3E635] tabular-nums">
                {formatINR(data.finalPrice ?? data.product.price)}
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#52525B] dark:text-[#A1A1AA]">Active Account</span>
            <span className="font-mono text-sm font-semibold text-[#3F6212] dark:text-[#A3E635]">
              {data?.username || activeUser || 'QubitLab Member'}
            </span>
          </div>
        )}
      </div>

      {/* Share Referral Code */}
      <div className="rounded-2xl border border-[#E4E4E7] dark:border-white/[0.1] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#111114]">
        <div className="flex items-center gap-2.5 text-left">
          <Share2 strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635] shrink-0" aria-hidden="true" />
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            Share for <strong className="text-[#09090B] dark:text-white">10%–15% OFF</strong>:{' '}
            <span className="font-mono font-bold text-[#09090B] dark:text-[#A3E635]">{referralCode}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="h-9 min-h-[36px] px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-xs font-semibold text-[#09090B] dark:text-white hover:border-[#A3E635] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          {copied ? (
            <Check strokeWidth={2.2} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
          ) : (
            <Copy strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy Code'}</span>
        </button>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {data?.kind === 'purchase' && data.product && (
          <button
            type="button"
            onClick={() =>
              onTriggerDownload({
                id: data.product!.id,
                filename: buildTrialFilename(data.product!),
                fileSize: 'PNG Trial',
                fileType: 'PNG',
                mode: 'download',
                subtitle: data.categoryName || 'QubitLab Pack',
                product: data.product,
                categoryName: data.categoryName,
              })
            }
            className="h-11 min-h-[44px] px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all ql-focus"
          >
            <Download strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
            <span>Download Trial File</span>
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            data?.product
              ? onNavigate({ page: 'category', categoryId: data.product.categoryId })
              : onNavigate({ page: 'home' })
          }
          className={`h-11 min-h-[44px] px-6 rounded-full text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all ql-focus ${
            data?.kind === 'purchase'
              ? 'border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white hover:border-[#A3E635]'
              : 'bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B]'
          }`}
        >
          <span>{data?.product ? 'Back to Vault' : 'Explore QubitLab'}</span>
          <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
