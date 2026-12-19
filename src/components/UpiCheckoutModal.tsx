import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import type {
  PaymentMethodId,
  Product,
  ThankYouData,
  UpiOrder,
  UserProfile,
} from '../types/store';
import { formatINR } from '../data/products';
import { sanitizeReferralCode } from '../utils/sanitize';
import { calculateDiscountedTotal, UTR_REGEX } from '../utils/pricing';
import {
  createUpiOrder,
  fetchOrderStatus,
  submitOrderUtr,
} from '../utils/purchases';

interface UpiCheckoutModalProps {
  product: Product | null;
  categoryName: string;
  user: UserProfile | null;
  purchasedIds: string[];
  existingOrders: UpiOrder[];
  onRequireSignIn: () => void;
  onClose: () => void;
  onOrderUpdated: (order: UpiOrder) => void;
  onOrderVerified: (productId: string, order: UpiOrder) => void;
  onDownloadProduct: (product: Product, categoryName: string) => void;
  onViewThankYou: (summary: ThankYouData) => void;
}

const PAYMENT_APPS: { id: PaymentMethodId; label: string }[] = [
  { id: 'phonepe', label: 'PhonePe' },
  { id: 'gpay', label: 'Google Pay' },
  { id: 'paytm', label: 'Paytm' },
  { id: 'upi', label: 'Any UPI App' },
];

type GatewayStep =
  | 'loading'
  | 'signin'
  | 'already-owned'
  | 'scan'
  | 'utr'
  | 'verifying'
  | 'pending'
  | 'verified';

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function AnimatedCheckBurst() {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <div className="relative mx-auto h-16 w-16 flex items-center justify-center">
      {rays.map((deg) => (
        <motion.span
          key={deg}
          aria-hidden="true"
          initial={{ scale: 0, opacity: 0.9 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          style={{ transform: `rotate(${deg}deg)` }}
          className="absolute inset-0 flex justify-center pointer-events-none"
        >
          <span className="h-2.5 w-1 rounded-full bg-[#A3E635]" />
        </motion.span>
      ))}
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className="h-14 w-14 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center shadow-[0_0_28px_rgba(163,230,53,0.35)]"
      >
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" aria-hidden="true">
          <motion.path
            d="M5 13l4 4L19 7"
            stroke="#09090B"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.42, delay: 0.12, ease: 'easeOut' }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

export function UpiCheckoutModal({
  product,
  categoryName,
  user,
  purchasedIds,
  existingOrders,
  onRequireSignIn,
  onClose,
  onOrderUpdated,
  onOrderVerified,
  onDownloadProduct,
  onViewThankYou,
}: UpiCheckoutModalProps) {
  const [step, setStep] = useState<GatewayStep>('loading');
  const [order, setOrder] = useState<UpiOrder | null>(null);
  const [method, setMethod] = useState<PaymentMethodId>('phonepe');
  const [referralOpen, setReferralOpen] = useState(false);
  const [referralInput, setReferralInput] = useState('');
  const [appliedReferral, setAppliedReferral] = useState('');
  const [referralMsg, setReferralMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [msLeft, setMsLeft] = useState(10 * 60 * 1000);
  const pollRef = useRef<number | null>(null);

  const initOrder = useCallback(
    async (prod: Product, refCode: string, payMethod: PaymentMethodId) => {
      if (!user) {
        setStep('signin');
        return;
      }

      // Immediate client-side anti-double-payment check (also strictly enforced on server)
      if (purchasedIds.includes(prod.id)) {
        const verified = existingOrders.find(
          (o) => o.productId === prod.id && o.status === 'VERIFIED'
        );
        setOrder(verified ?? null);
        setStep('already-owned');
        return;
      }

      const localPending = existingOrders.find(
        (o) => o.productId === prod.id && o.status === 'PENDING_VERIFICATION'
      );
      if (localPending) {
        setOrder(localPending);
        setStep('pending');
        return;
      }

      setStep('loading');
      setError(null);

      const res = await createUpiOrder({
        productId: prod.id,
        referralCode: refCode,
        method: payMethod,
        idempotencyKey: `${user.id}_${prod.id}`,
      });

      if (!res.ok) {
        setError(res.error || 'Could not initialize UPI order.');
        setStep('scan');
        return;
      }

      if (res.alreadyOwned) {
        setOrder(res.order ?? null);
        if (res.order) onOrderVerified(prod.id, res.order);
        setStep('already-owned');
        return;
      }

      if (res.pendingVerification && res.order) {
        setOrder(res.order);
        onOrderUpdated(res.order);
        setStep('pending');
        return;
      }

      if (res.order) {
        setOrder(res.order);
        setMsLeft(Math.max(0, res.order.expiresAt - Date.now()));
        onOrderUpdated(res.order);
        setStep('scan');
      }
    },
    [user, purchasedIds, existingOrders, onOrderUpdated, onOrderVerified]
  );

  // Initialize once when product opens
  useEffect(() => {
    if (!product) {
      setOrder(null);
      setError(null);
      setUtrInput('');
      setReferralOpen(false);
      setReferralInput('');
      setAppliedReferral('');
      setReferralMsg(null);
      setIsSubmitting(false);
      return;
    }
    initOrder(product, '', method);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, user?.id]);

  // Escape key closes modal safely
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, isSubmitting, onClose]);

  // Live 10-minute expiry countdown timer
  useEffect(() => {
    if (!order || step === 'pending' || step === 'verified' || step === 'already-owned') return;
    const tick = () => {
      const remaining = Math.max(0, order.expiresAt - Date.now());
      setMsLeft(remaining);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order, step]);

  // Poll server gently while pending verification so Webhook / Admin approval unlocks live
  useEffect(() => {
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (step !== 'pending' || !order || !product) return;

    pollRef.current = window.setInterval(async () => {
      const fresh = await fetchOrderStatus(order.orderId);
      if (!fresh) return;
      setOrder(fresh);
      onOrderUpdated(fresh);
      if (fresh.status === 'VERIFIED') {
        onOrderVerified(product.id, fresh);
        setStep('verified');
      }
    }, 8000);

    return () => {
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [step, order, product, onOrderUpdated, onOrderVerified]);

  if (!product) return null;

  const isExpired = Boolean(order && msLeft <= 0 && step === 'scan');
  const displayPrice = order ? order.lockedAmount : product.price;
  const displayDiscount = order ? order.discountPercent : 0;

  const handleApplyReferral = async () => {
    if (!user || isSubmitting) return;
    const clean = sanitizeReferralCode(referralInput);
    setReferralInput(clean);
    if (!clean) {
      setAppliedReferral('');
      setReferralMsg(null);
      await initOrder(product, '', method);
      return;
    }
    const check = calculateDiscountedTotal(product.price, clean);
    if (!check.recognized) {
      setReferralMsg({ type: 'err', text: 'Code not recognized. Try QUBIT15 or QUBIT10.' });
      return;
    }
    setAppliedReferral(check.code);
    setReferralMsg({ type: 'ok', text: `${check.code} locked — ${check.discountPercent}% off.` });
    await initOrder(product, check.code, method);
  };

  const handleCopyUpi = () => {
    const id = order?.upiId || '9279225020@ibl';
    navigator.clipboard?.writeText(id);
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleLaunchUpiApp = (appId: PaymentMethodId) => {
    setMethod(appId);
    if (!order || isExpired) return;
    // Trigger NPCI deep link directly on mobile UPI apps
    const link = document.createElement('a');
    link.href = order.upiDeepLink;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || isSubmitting) return;
    const cleanUtr = utrInput.replace(/\D/g, '').slice(0, 12);
    if (!UTR_REGEX.test(cleanUtr)) {
      setError('Enter the exact 12-digit numeric UPI UTR / Reference number.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    setStep('verifying');

    try {
      const res = await submitOrderUtr({
        orderId: order.orderId,
        utr: cleanUtr,
        method,
      });
      if (!res.ok) {
        if (res.order) {
          setOrder(res.order);
          onOrderUpdated(res.order);
          if (res.order.status === 'PENDING_VERIFICATION') {
            setStep('pending');
            return;
          }
          if (res.order.status === 'VERIFIED') {
            onOrderVerified(product.id, res.order);
            setStep('verified');
            return;
          }
        }
        setError(res.error || 'Could not submit UTR. Please double-check the 12 digits.');
        setStep('utr');
        return;
      }

      if (res.order) {
        setOrder(res.order);
        onOrderUpdated(res.order);
      }
      setStep('pending');
    } finally {
      setIsSubmitting(false);
    }
  };

  const methodLabel = PAYMENT_APPS.find((p) => p.id === method)?.label || 'UPI';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upi-gateway-title"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 12 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[440px] my-auto rounded-3xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] p-5 sm:p-6 ql-floating-modal overflow-hidden"
        >
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close UPI checkout"
            className="absolute top-4 right-4 h-8 w-8 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] flex items-center justify-center text-[#52525B] dark:text-[#D4D4D8] hover:text-[#09090B] dark:hover:text-white disabled:opacity-40 cursor-pointer z-10"
          >
            <X strokeWidth={1.8} className="h-4 w-4" />
          </button>

          {/* Header Trust Row */}
          <div className="pr-10 mb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 font-mono text-[10px] font-bold text-[#3F6212] dark:text-[#A3E635]">
              <ShieldCheck strokeWidth={2} className="h-3 w-3" aria-hidden="true" />
              <span>0% Gateway Fee • Direct Bank UPI</span>
            </span>
            <h2
              id="upi-gateway-title"
              className="mt-2 font-display text-lg font-bold tracking-[-0.02em] text-[#09090B] dark:text-white leading-snug truncate"
            >
              {product.title}
            </h2>
            <p className="text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
              QubitLab • {order?.payeeName || 'Archana Kumari'}
              {order?.orderId ? ` · ${order.orderId}` : ''}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {/* LOADING */}
            {step === 'loading' && (
              <motion.div
                key="gw-loading"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="py-14 flex flex-col items-center justify-center gap-3 text-center"
              >
                <Loader2 strokeWidth={2.2} className="h-8 w-8 animate-spin text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                <p className="text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
                  Locking order price &amp; generating UPI QR...
                </p>
              </motion.div>
            )}

            {/* SIGN IN REQUIRED */}
            {step === 'signin' && (
              <motion.div
                key="gw-signin"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="py-6 text-center space-y-4"
              >
                <div className="mx-auto h-12 w-12 rounded-2xl bg-[#A3E635]/15 border border-[#A3E635]/40 text-[#3F6212] dark:text-[#A3E635] flex items-center justify-center">
                  <ShieldCheck strokeWidth={1.8} className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                    Sign in to lock your order
                  </h3>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-xs mx-auto leading-relaxed">
                    Sign in with a quick 6-digit OTP so we can protect you from double payments and unlock downloads permanently on your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireSignIn();
                  }}
                  className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold cursor-pointer ql-btn-primary ql-focus"
                >
                  Continue to Login / OTP
                </button>
              </motion.div>
            )}

            {/* ALREADY PURCHASED LOCK (NO QR SHOWN) */}
            {step === 'already-owned' && (
              <motion.div
                key="gw-owned"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="py-5 text-center space-y-4"
              >
                <AnimatedCheckBurst />
                <div className="space-y-1">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#A3E635] text-[#09090B] text-[11px] font-bold">
                    Already Purchased ✓
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#09090B] dark:text-white pt-1">
                    No payment needed
                  </h3>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                    Double-payment protection blocked a second charge. Your copy is unlocked and ready to download.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDownloadProduct(product, categoryName);
                  }}
                  className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer ql-btn-primary ql-focus"
                >
                  <Download strokeWidth={2.2} className="h-4 w-4" />
                  <span>Download File</span>
                </button>
              </motion.div>
            )}

            {/* STEP 1: SCAN QR / ONE-TAP MOBILE UPI INTENT */}
            {step === 'scan' && (
              <motion.div
                key="gw-scan"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                {/* Locked Amount + Live 10-min Countdown */}
                <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                      Final Price (0% Fee · No Hidden Charges)
                    </p>
                    <motion.p
                      key={displayPrice}
                      initial={{ scale: 1.08, color: '#A3E635' }}
                      animate={{ scale: 1, color: '' }}
                      transition={{ duration: 0.3 }}
                      className="font-mono text-2xl font-bold text-[#09090B] dark:text-white tabular-nums leading-none mt-1"
                    >
                      {formatINR(displayPrice)}
                    </motion.p>
                  </div>

                  <div className="text-right">
                    <span
                      title="Real payment QR session expiry"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-xs font-bold tabular-nums ${
                        isExpired
                          ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400'
                          : 'border-[#A3E635]/45 bg-[#A3E635]/12 text-[#3F6212] dark:text-[#A3E635]'
                      }`}
                    >
                      {!isExpired && (
                        <span className="h-2 w-2 rounded-full bg-[#A3E635] animate-pulse" aria-hidden="true" />
                      )}
                      <Clock strokeWidth={2} className="h-3 w-3" aria-hidden="true" />
                      <span>{isExpired ? 'QR EXPIRED' : formatCountdown(msLeft)}</span>
                    </span>
                    <p className="text-[10px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                      {displayDiscount > 0
                        ? `${appliedReferral || order?.referralCode} (-${displayDiscount}%)`
                        : 'QR session timer'}
                    </p>
                  </div>
                </div>

                {/* Animated QR Code Frame with Lime Corner Brackets & Laser Scan Line */}
                <div className="rounded-2xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] p-4 flex flex-col items-center gap-3">
                  <div
                    role="img"
                    aria-label={
                      order && !isExpired
                        ? `UPI payment QR code for ${formatINR(displayPrice)} payable to ${order.payeeName}`
                        : 'Expired UPI payment QR code'
                    }
                    className="relative p-3.5 rounded-xl bg-white shadow-sm"
                  >
                    {/* 4 Lime Green Scanning Corner Brackets */}
                    <span aria-hidden="true" className="absolute -top-0.5 -left-0.5 h-6 w-6 border-t-[3px] border-l-[3px] border-[#A3E635] rounded-tl-lg" />
                    <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 h-6 w-6 border-t-[3px] border-r-[3px] border-[#A3E635] rounded-tr-lg" />
                    <span aria-hidden="true" className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-[3px] border-l-[3px] border-[#A3E635] rounded-bl-lg" />
                    <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-[3px] border-r-[3px] border-[#A3E635] rounded-br-lg" />

                    {/* Continuous Glowing Lime Laser Scan-Line */}
                    {!isExpired && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ y: [0, 152, 0] }}
                        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute left-3 right-3 top-3 h-[2px] rounded-full bg-[#A3E635] shadow-[0_0_12px_3px_rgba(163,230,53,0.75)] z-10"
                      />
                    )}

                    {order && !isExpired ? (
                      <QRCodeSVG
                        value={order.upiDeepLink}
                        size={160}
                        level="M"
                        bgColor="#FFFFFF"
                        fgColor="#09090B"
                        includeMargin={false}
                      />
                    ) : (
                      <div className="h-[160px] w-[160px] flex flex-col items-center justify-center gap-2 text-center p-3">
                        <p className="text-xs font-semibold text-[#09090B]">
                          {isExpired ? 'QR Expired' : 'Unable to load QR'}
                        </p>
                        <button
                          type="button"
                          onClick={() => initOrder(product, appliedReferral, method)}
                          className="h-8 px-3 rounded-full bg-[#A3E635] text-[#09090B] text-[11px] font-bold cursor-pointer"
                        >
                          Generate Fresh QR
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Copyable Merchant UPI ID */}
                  <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.1]">
                    <span className="font-mono text-xs font-semibold text-[#09090B] dark:text-white truncate">
                      {order?.upiId || '9279225020@ibl'}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-[11px] font-bold cursor-pointer active:scale-[0.95] transition-transform shrink-0"
                    >
                      {copiedUpi ? (
                        <Check strokeWidth={2.4} className="h-3 w-3" />
                      ) : (
                        <Copy strokeWidth={2} className="h-3 w-3" />
                      )}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* One-Tap Mobile Pay Intent Pills */}
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_APPS.map((app) => {
                    const active = method === app.id;
                    return (
                      <motion.button
                        key={app.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleLaunchUpiApp(app.id)}
                        disabled={isExpired}
                        className={`h-10 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 ${
                          active
                            ? 'border-[#A3E635] bg-[#A3E635]/12 text-[#09090B] dark:text-white'
                            : 'border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#09090B] text-[#52525B] dark:text-[#D4D4D8] hover:border-[#A3E635]'
                        }`}
                      >
                        <span>{app.label}</span>
                        <ExternalLink strokeWidth={1.8} className="h-3 w-3 opacity-70" aria-hidden="true" />
                      </motion.button>
                    );
                  })}
                </div>

                {/* Collapsible Referral Accordion */}
                <div className="rounded-xl border border-[#E4E4E7] dark:border-white/[0.1] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setReferralOpen((v) => !v)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Tag strokeWidth={1.8} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                      <span>Have a referral code? (try QUBIT15)</span>
                    </span>
                    <span className="font-mono text-[10px]">{referralOpen ? 'Hide' : 'Apply'}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {referralOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-3.5 pb-3 space-y-2 overflow-hidden"
                      >
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={20}
                            value={referralInput}
                            onChange={(e) => setReferralInput(sanitizeReferralCode(e.target.value))}
                            placeholder="QUBIT15"
                            aria-label="Referral code"
                            className="flex-1 h-9 px-3 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] font-mono text-xs uppercase text-[#09090B] dark:text-white focus:outline-none focus:border-[#A3E635]"
                          />
                          <button
                            type="button"
                            onClick={handleApplyReferral}
                            className="h-9 px-3.5 rounded-lg bg-[#09090B] dark:bg-white text-white dark:text-[#09090B] text-xs font-bold cursor-pointer active:scale-[0.97]"
                          >
                            Apply
                          </button>
                        </div>
                        {referralMsg && (
                          <p
                            role={referralMsg.type === 'err' ? 'alert' : 'status'}
                            className={`text-[11px] font-medium ${
                              referralMsg.type === 'ok'
                                ? 'text-[#3F6212] dark:text-[#A3E635]'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {referralMsg.text}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 px-3 py-2 rounded-xl border border-red-500/40 bg-red-500/5 text-xs text-[#09090B] dark:text-white"
                  >
                    <AlertCircle strokeWidth={1.8} className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={!order || isExpired}
                  onClick={() => {
                    setError(null);
                    setStep('utr');
                  }}
                  className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer ql-btn-primary ql-focus"
                >
                  <span>I Have Paid {formatINR(displayPrice)} — Enter UTR</span>
                  <ArrowRight strokeWidth={2.2} className="h-4 w-4" aria-hidden="true" />
                </motion.button>
              </motion.div>
            )}

            {/* STEP 2: ENTER 12-DIGIT UTR */}
            {step === 'utr' && order && (
              <motion.form
                key="gw-utr"
                onSubmit={handleSubmitUtr}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] p-3.5 text-xs flex items-center justify-between">
                  <div>
                    <span className="text-[#52525B] dark:text-[#A1A1AA] block">Order ID</span>
                    <span className="font-mono font-bold text-[#09090B] dark:text-white">
                      {order.orderId}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#52525B] dark:text-[#A1A1AA] block">Paid Amount</span>
                    <span className="font-mono font-bold text-[#3F6212] dark:text-[#A3E635] tabular-nums">
                      {formatINR(order.lockedAmount)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="ql-utr-input"
                      className="text-xs font-semibold text-[#09090B] dark:text-white"
                    >
                      12-Digit UPI UTR / Reference No.
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                      {utrInput.length}/12
                    </span>
                  </div>
                  <input
                    id="ql-utr-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={utrInput}
                    onChange={(e) => {
                      setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12));
                      if (error) setError(null);
                    }}
                    placeholder="e.g. 435612987012"
                    aria-invalid={Boolean(error)}
                    className="w-full h-12 px-4 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] font-mono text-base tracking-[0.14em] text-[#09090B] dark:text-white placeholder:tracking-normal placeholder:text-xs placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635] focus:ring-2 focus:ring-[#A3E635]/25"
                  />
                  <p className="mt-1.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                    Find this 12-digit UTR inside PhonePe / GPay / Paytm under Transaction Details. Each UTR can only be used once.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 px-3 py-2 rounded-xl border border-red-500/40 bg-red-500/5 text-xs text-[#09090B] dark:text-white"
                  >
                    <AlertCircle strokeWidth={1.8} className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setStep('scan')}
                    className="h-11 px-4 rounded-full border border-[#D4D4D8] dark:border-white/20 text-xs font-semibold text-[#09090B] dark:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft strokeWidth={1.8} className="h-3.5 w-3.5" />
                    <span>QR</span>
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    disabled={isSubmitting || utrInput.length !== 12}
                    className="flex-1 h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ql-btn-primary ql-focus"
                  >
                    <span>Submit UTR for Verification</span>
                  </motion.button>
                </div>
              </motion.form>
            )}

            {/* STEP 3: VERIFYING (PULSING LIME RING) */}
            {step === 'verifying' && (
              <motion.div
                key="gw-verifying"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center justify-center gap-4 text-center"
              >
                <div className="relative h-16 w-16 flex items-center justify-center">
                  <motion.span
                    animate={{ scale: [1, 1.4, 1], opacity: [0.55, 0, 0.55] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full border-2 border-[#A3E635]"
                  />
                  <span className="h-12 w-12 rounded-full bg-[#A3E635]/15 border border-[#A3E635] flex items-center justify-center">
                    <Loader2 strokeWidth={2.2} className="h-6 w-6 animate-spin text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                    Checking UTR safely...
                  </h3>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">
                    Preventing duplicate claims and locking your order.
                  </p>
                </div>
              </motion.div>
            )}

            {/* STEP 4A: PENDING VERIFICATION LOCK */}
            {step === 'pending' && order && (
              <motion.div
                key="gw-pending"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="py-4 text-center space-y-4"
              >
                <AnimatedCheckBurst />
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/40 font-mono text-[10px] font-bold text-[#3F6212] dark:text-[#A3E635]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#A3E635] animate-pulse" />
                    PENDING VERIFICATION
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#09090B] dark:text-white pt-1">
                    Do not pay again!
                  </h3>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-xs mx-auto leading-relaxed">
                    Your UTR is locked and waiting for bank confirmation (auto-approved via webhook or admin check).
                  </p>
                </div>

                <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] p-3.5 text-xs space-y-1.5 font-mono text-left">
                  <div className="flex justify-between">
                    <span className="text-[#52525B] dark:text-[#A1A1AA]">Order ID</span>
                    <span className="font-bold text-[#09090B] dark:text-white">{order.orderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#52525B] dark:text-[#A1A1AA]">Submitted UTR</span>
                    <span className="font-bold text-[#3F6212] dark:text-[#A3E635]">{order.utr}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#52525B] dark:text-[#A1A1AA]">Locked Amount</span>
                    <span className="font-bold text-[#09090B] dark:text-white tabular-nums">
                      {formatINR(order.lockedAmount)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold cursor-pointer ql-btn-primary ql-focus"
                >
                  Done — Back to Pack
                </button>
              </motion.div>
            )}

            {/* STEP 4B: VERIFIED & UNLOCKED */}
            {step === 'verified' && order && (
              <motion.div
                key="gw-verified"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="py-4 text-center space-y-4"
              >
                <AnimatedCheckBurst />
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-bold text-[#09090B] dark:text-white">
                    Payment Verified!
                  </h3>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    <strong>{product.title}</strong> is unlocked permanently on your account.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onViewThankYou({
                        kind: 'purchase',
                        title: 'Payment Verified!',
                        subtitle: `${product.title} is unlocked on your QubitLab account.`,
                        orderId: order.orderId,
                        utr: order.utr,
                        orderStatus: 'VERIFIED',
                        product,
                        categoryName,
                        paymentMethodLabel: methodLabel,
                        finalPrice: order.lockedAmount,
                        discountPercent: order.discountPercent,
                        referralCode: order.referralCode || 'QUBIT15',
                      })
                    }
                    className="w-full h-11 min-h-[44px] rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-sm font-bold cursor-pointer ql-btn-primary ql-focus"
                  >
                    View Receipt &amp; Download
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
