import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Download,
  Image as ImageIcon,
  ShieldCheck,
  X,
} from 'lucide-react';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import type { DownloadTask } from '../types/store';
import {
  generateProductTrialImage,
  triggerBlobDownload,
  type GeneratedTrialAsset,
} from '../utils/generateTrialImage';

interface DownloadModalProps {
  task: DownloadTask | null;
  onClose: () => void;
}

export function DownloadModal({ task, onClose }: DownloadModalProps) {
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [asset, setAsset] = useState<GeneratedTrialAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const assetRef = useRef<GeneratedTrialAsset | null>(null);

  useEffect(() => {
    assetRef.current = asset;
  }, [asset]);

  useEffect(() => {
    if (!task) {
      if (assetRef.current?.previewUrl) {
        URL.revokeObjectURL(assetRef.current.previewUrl);
      }
      setAsset(null);
      setProgress(0);
      setCompleted(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setProgress(0);
    setCompleted(false);
    setAsset(null);
    setError(null);

    const startTime = performance.now();
    const duration = 1400;
    let rafId = 0;

    const assetPromise = task.product
      ? generateProductTrialImage(task.product, task.categoryName ?? 'QubitLab')
      : Promise.resolve(null);

    const tick = async (now: number) => {
      if (cancelled) return;
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 1.9);
      const next = Math.min(100, Math.round(eased * 100));
      setProgress(next);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        try {
          const generated = await assetPromise;
          if (cancelled) {
            if (generated?.previewUrl) URL.revokeObjectURL(generated.previewUrl);
            return;
          }
          if (generated) {
            setAsset(generated);
            triggerBlobDownload(generated.previewUrl, generated.filename);
          }
          setCompleted(true);
        } catch (err) {
          if (!cancelled) {
            setError(
              err instanceof Error
                ? err.message
                : 'Could not generate downloadable file.'
            );
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [task, onClose]);

  const handleSaveAgain = () => {
    if (!asset) return;
    triggerBlobDownload(asset.previewUrl, asset.filename);
  };

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dl-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] p-6 ql-floating-modal space-y-5"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close download modal"
              className="absolute top-4 right-4 h-8 w-8 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] flex items-center justify-center text-[#52525B] dark:text-[#D4D4D8] cursor-pointer"
            >
              <X strokeWidth={1.75} className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-4 pr-8">
              <div className="relative shrink-0">
                <div className="h-14 w-12 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] flex items-center justify-center">
                  <ImageIcon
                    strokeWidth={1.75}
                    className={`h-5 w-5 ${
                      completed
                        ? 'text-[#3F6212] dark:text-[#A3E635]'
                        : 'text-[#09090B] dark:text-white'
                    }`}
                  />
                </div>
                <span className="absolute -bottom-1.5 -right-2 px-1.5 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] font-mono text-[9px] font-bold">
                  PNG
                </span>
              </div>

              <div className="min-w-0">
                <h3
                  id="dl-title"
                  className="text-sm font-bold text-[#09090B] dark:text-white truncate"
                >
                  {asset?.filename ?? task.filename}
                </h3>
                <p className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                  {asset?.sizeLabel ?? task.fileSize} · 1080×1350 PNG
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-medium text-[#09090B] dark:text-[#D4D4D8]">
                  {completed ? (
                    <span className="h-5 w-5 rounded-full bg-[#A3E635] text-[#09090B] flex items-center justify-center">
                      <Check strokeWidth={2.5} className="h-3 w-3" />
                    </span>
                  ) : (
                    <QubitBouncingLoader size="sm" tone="lime" label="Preparing download" />
                  )}
                  <span
                    className={
                      completed
                        ? 'text-[#3F6212] dark:text-[#A3E635] font-semibold'
                        : ''
                    }
                  >
                    {error
                      ? 'Download failed'
                      : completed
                      ? 'Saved to device'
                      : progress < 40
                      ? 'Rendering PNG...'
                      : 'Preparing file...'}
                  </span>
                </div>
                <span className="font-mono font-bold text-[#09090B] dark:text-white tabular-nums">
                  {progress}%
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[#E4E4E7] dark:bg-white/[0.1] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#A3E635]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.08, ease: 'linear' }}
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#09090B] dark:text-white font-medium">
                {error}
              </p>
            )}

            {completed && asset && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.08]">
                  <img
                    src={asset.previewUrl}
                    alt={asset.filename}
                    className="h-20 w-16 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0 text-xs space-y-1">
                    <p className="font-semibold text-[#09090B] dark:text-white truncate">
                      Trial file ready
                    </p>
                    <p className="text-[#52525B] dark:text-[#A1A1AA] leading-snug">
                      Download started automatically. Tap <strong>Save Again</strong> if needed.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveAgain}
                    className="flex-1 h-10 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ql-btn-primary ql-focus"
                  >
                    <Download strokeWidth={2} className="h-3.5 w-3.5" />
                    <span>Save Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-5 rounded-full border border-[#D4D4D8] dark:border-white/20 text-[#09090B] dark:text-white text-xs font-semibold cursor-pointer ql-btn-secondary ql-focus"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}

            {!completed && (
              <div className="flex items-center gap-1.5 text-xs font-mono text-[#71717A]">
                <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                <span>Rendered locally on your device</span>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
