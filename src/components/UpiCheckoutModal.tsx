import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, CheckCircle2, Loader2, ShieldCheck, Tag, X } from 'lucide-react';
import type { Product } from '../types/store';
import { formatINR } from '../data/products';
import { sanitizeReferralCode } from '../utils/sanitize';
import { verifyCheckoutOnServer } from '../utils/purchases';

interface UpiCheckoutModalProps {
  product: Product | null;
  categoryName: string;
  isAuthenticated: boolean;
  onRequireSignIn: () => void;
  onClose: () => void;
  onPaymentSuccess: (productIds: string[]) => void;
}

const PAYMENT_METHODS = [
  { id: 'phonepe', label: 'PhonePe' },
  { id: 'paytm', label: 'Paytm' },
  { id: 'gpay', label: 'Google Pay' },
  { id: 'upi', label: 'Any UPI App' },
] as const;

type CheckoutStage = 'idle' | 'verifying' | 'success';

export function UpiCheckoutModal({
  product,
  categoryName,
  isAuthenticated,
  onRequireSignIn,
  onClose,
  onPaymentSuccess,
}: UpiCheckoutModalProps) {
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]['id']>('phonepe');
  const [referralInput, setReferralInput] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [referralMsg, setReferralMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [stage, setStage] = useState<CheckoutStage>('idle');

  useEffect(() => {
    if (!product) {
      setStage('idle');
      setReferralInput('');
      setDiscountPercent(0);
      setReferralMsg(null);
      setPayError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage !== 'verifying') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, stage, onClose]);

  if (!product) return null;

  const discountAmount = Math.round((product.price * discountPercent) / 100);
  const finalPrice = Math.max(0, product.price - discountAmount);

  const handleApplyReferral = () => {
    const code = sanitizeReferralCode(referralInput);
    setReferralInput(code);
    if (!code) {
      setDiscountPercent(0);
      setReferralMsg(null);
      return;
    }
    if (code === 'QUBIT15') {
      setDiscountPercent(15);
      setReferralMsg({ type: 'ok', text: 'QUBIT15 applied — 15% off.' });
    } else if (code === 'QUBIT10') {
      setDiscountPercent(10);
      setReferralMsg({ type: 'ok', text: 'QUBIT10 applied — 10% off.' });
    } else {
      setDiscountPercent(0);
      setReferralMsg({ type: 'err', text: 'Code not recognized. Try QUBIT15.' });
    }
  };

  const handlePay = () => {
    if (stage !== 'idle') return;
    if (!isAuthenticated) {
      onClose();
      onRequireSignIn();
      return;
    }
    setPayError(null);
    setStage('verifying');

    window.setTimeout(async () => {
      const res = await verifyCheckoutOnServer(
        product.id,
        method,
        sanitizeReferralCode(referralInput)
      );
      if (!res.ok || !res.productIds) {
        setStage('idle');
        setPayError(res.error || 'Could not verify payment.');
        return;
      }
      setStage('success');
      onPaymentSuccess(res.productIds);
    }, 1500);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upi-checkout-title"
        onClick={() => {
          if (stage !== 'verifying') onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] p-6 shadow-2xl overflow-hidden"
        >
          <button
            type="button"
            disabled={stage === 'verifying'}
            onClick={onClose}
            aria-label="Close checkout"
            className="absolute top-4 right-4 h-8 w-8 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] flex items-center justify-center text-[#52525B] dark:text-[#D4D4D8] disabled:opacity-40 cursor-pointer"
          >
            <X strokeWidth={1.75} className="h-4 w-4" />
          </button>

          <AnimatePresence mode="wait">
            {stage === 'success' ? (
              <motion.div
                key="success-view"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="py-5 text-center space-y-4"
              >
                <div className="mx-auto h-14 w-14 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center shadow-[0_0_24px_rgba(163,230,53,0.28)]">
                  <CheckCircle2 strokeWidth={2.2} className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#09090B] dark:text-white">
                    Payment Successful
                  </h2>
                  <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                    <strong className="text-[#09090B] dark:text-white">{product.title}</strong> is unlocked in this browser.
                  </p>
                </div>

                <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] p-3.5 text-xs font-mono text-[#52525B] dark:text-[#A1A1AA] flex items-center justify-between">
                  <span>{PAYMENT_METHODS.find((m) => m.id === method)?.label} · Trial</span>
                  <span className="font-bold text-[#65A30D] dark:text-[#A3E635] tabular-nums">
                    {formatINR(finalPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold cursor-pointer active:scale-[0.98] transition-all"
                >
                  Back to Pack — Download File
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="form-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                <div className="pr-8">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#65A30D] dark:text-[#A3E635]">
                    <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5" />
                    QubitLab UPI Checkout
                  </span>
                  <h2
                    id="upi-checkout-title"
                    className="mt-1 font-display text-lg font-bold tracking-[-0.02em] text-[#09090B] dark:text-white leading-snug"
                  >
                    {product.title}
                  </h2>
                  <p className="text-xs font-mono text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                    {categoryName} · {product.format}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-2">
                    Payment method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map((pm) => {
                      const active = method === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setMethod(pm.id)}
                          className={`h-10 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#A3E635] bg-[#A3E635]/12 text-[#09090B] dark:text-white font-semibold'
                              : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] hover:text-[#09090B] dark:border-white/[0.1] dark:bg-[#09090B] dark:text-[#A1A1AA] dark:hover:text-white'
                          }`}
                        >
                          <span>{pm.label}</span>
                          {active && (
                            <Check strokeWidth={2.4} className="h-3.5 w-3.5 text-[#65A30D] dark:text-[#A3E635]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="referral-code-input"
                    className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] mb-1.5"
                  >
                    Referral code (optional — try{' '}
                    <span className="font-mono font-semibold text-[#65A30D] dark:text-[#A3E635]">
                      QUBIT15
                    </span>
                    )
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Tag strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" />
                      <input
                        id="referral-code-input"
                        type="text"
                        maxLength={20}
                        value={referralInput}
                        onChange={(e) => setReferralInput(sanitizeReferralCode(e.target.value))}
                        placeholder="QUBIT15"
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] font-mono text-xs uppercase text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyReferral}
                      className="h-10 px-4 rounded-xl border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white hover:border-[#09090B] dark:hover:border-white/45 text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  {referralMsg && (
                    <p
                      className={`mt-1.5 text-xs font-medium ${
                        referralMsg.type === 'ok'
                          ? 'text-[#65A30D] dark:text-[#A3E635]'
                          : 'text-[#09090B] dark:text-[#D4D4D8]'
                      }`}
                    >
                      {referralMsg.text}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#52525B] dark:text-[#A1A1AA]">
                    <span>Pack price</span>
                    <span className="font-mono tabular-nums">{formatINR(product.price)}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div className="flex items-center justify-between text-[#65A30D] dark:text-[#A3E635] font-semibold">
                      <span>Referral ({discountPercent}%)</span>
                      <span className="font-mono tabular-nums">-{formatINR(discountAmount)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#09090B] dark:text-white">
                      Total
                    </span>
                    <span className="font-mono text-xl font-bold text-[#09090B] dark:text-white tabular-nums">
                      {formatINR(finalPrice)}
                    </span>
                  </div>
                </div>

                {payError && (
                  <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#09090B]/30 dark:border-white/30 text-xs text-[#09090B] dark:text-white">
                    <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{payError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={stage === 'verifying'}
                  onClick={handlePay}
                  className="w-full h-11 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(163,230,53,0.22)] disabled:opacity-85 cursor-pointer active:scale-[0.98] transition-all ql-focus"
                >
                  {stage === 'verifying' ? (
                    <>
                      <Loader2 strokeWidth={2.2} className="h-4 w-4 animate-spin" />
                      <span>Verifying payment...</span>
                    </>
                  ) : !isAuthenticated ? (
                    <span>Sign In to Unlock ({formatINR(finalPrice)})</span>
                  ) : (
                    <span className="tabular-nums">Pay {formatINR(finalPrice)} (Trial Mode)</span>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
