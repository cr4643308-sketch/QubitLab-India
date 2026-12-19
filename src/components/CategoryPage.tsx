import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Braces,
  CheckCircle2,
  ChevronRight,
  Download,
  Lock,
} from 'lucide-react';
import { NeonStatusPill } from './NeonStatusPill';
import { CATEGORY_MAP, formatINR, PRODUCTS } from '../data/products';
import { CATEGORY_ICONS } from '../data/categoryIcons';
import type { DownloadTask, Product } from '../types/store';
import { buildTrialFilename } from '../utils/generateTrialImage';

interface CategoryPageProps {
  categoryId: string;
  progressMap: Record<string, boolean>;
  purchasedIds: string[];
  pendingProductIds?: string[];
  onToggleProgress: (productId: string) => void;
  onBuyProduct: (product: Product, categoryName: string) => void;
  onBackHome: () => void;
  onTriggerDownload: (task: DownloadTask) => void;
}

export function CategoryPage({
  categoryId,
  progressMap,
  purchasedIds,
  pendingProductIds = [],
  onToggleProgress,
  onBuyProduct,
  onBackHome,
  onTriggerDownload,
}: CategoryPageProps) {
  const category = CATEGORY_MAP[categoryId];
  const products = PRODUCTS.filter((p) => p.categoryId === categoryId);
  const CategoryIcon = CATEGORY_ICONS[categoryId] ?? Braces;

  if (!category) {
    return (
      <div className="rounded-2xl p-10 text-center ql-card-static">
        <h2 className="font-display text-xl font-bold text-[#09090B] dark:text-white">
          Category not found
        </h2>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-4 h-10 px-5 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer active:scale-[0.98]"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const handleDownload = (product: Product) => {
    onTriggerDownload({
      id: product.id,
      filename: buildTrialFilename(product),
      fileSize: 'PNG Trial',
      fileType: 'PNG',
      mode: 'download',
      subtitle: category.name,
      product,
      categoryName: category.name,
    });
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Breadcrumb + Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]"
        >
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-[#09090B] dark:hover:text-white transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight strokeWidth={1.75} className="h-3.5 w-3.5 opacity-60" />
          <span>Categories</span>
          <ChevronRight strokeWidth={1.75} className="h-3.5 w-3.5 opacity-60" />
          <span className="text-[#09090B] dark:text-white font-medium truncate max-w-[220px]">
            {category.name}
          </span>
        </nav>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] hover:border-[#A3E635] transition-colors cursor-pointer active:scale-[0.98]"
        >
          <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
      </div>

      {/* Category Header with Squircle Icon Badge & Editorial Heading */}
      <header className="rounded-2xl p-6 sm:p-8 ql-card-static flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-4 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="ql-squircle">
              <CategoryIcon strokeWidth={1.65} className="h-5 w-5" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7] dark:bg-[#A3E635]/10">
                {String(category.index).padStart(2, '0')} / 15
              </span>
              <span className="ql-micro-pill">{category.status.label}</span>
            </div>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white">
              Explore <span className="ql-editorial-italic">{category.name}</span>
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {category.tagline}
            </p>
          </div>
        </div>

        <div className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] shrink-0 tabular-nums sm:text-right">
          <span className="text-3xl font-bold text-[#09090B] dark:text-white block leading-none mb-1">
            {products.length}
          </span>
          packs available
        </div>
      </header>

      {/* Editorial Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {products.map((product, idx) => {
          const isDone = Boolean(progressMap[product.id]);
          const isUnlocked = purchasedIds.includes(product.id);
          const isPending = !isUnlocked && pendingProductIds.includes(product.id);

          return (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 26,
                delay: Math.min((idx % 3) * 0.045, 0.18),
              }}
              className={`group rounded-2xl p-6 ql-card flex flex-col justify-between gap-6 ${
                isUnlocked ? '!border-[#A3E635]' : isPending ? '!border-[#A3E635]/60' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="ql-squircle group-hover:scale-[1.08]">
                    <CategoryIcon strokeWidth={1.6} className="h-5 w-5" />
                  </span>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <span className="ql-micro-pill">Video</span>
                    <span className="ql-micro-pill">Notes</span>
                    {isUnlocked ? (
                      <NeonStatusPill variant="done" label="Unlocked" />
                    ) : isPending ? (
                      <NeonStatusPill variant="review" label="Pending" />
                    ) : isDone ? (
                      <NeonStatusPill variant="review" label="Saved" />
                    ) : null}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#09090B] dark:text-white leading-snug">
                    {product.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed line-clamp-2">
                    {product.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-lg font-bold text-[#09090B] dark:text-white tabular-nums block leading-none">
                    {formatINR(product.price)}
                  </span>
                  <span className="mt-1 block text-[10.5px] font-medium text-[#3F6212] dark:text-[#A3E635]">
                    0% Fee · No hidden charges
                  </span>
                  <span className="mt-1 inline-block ql-micro-pill">
                    {product.format}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleProgress(product.id)}
                    aria-label={isDone ? 'Unmark as done' : 'Mark as done'}
                    title={isDone ? 'Marked done' : 'Mark as done'}
                    className={`h-9 w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer active:scale-[0.96] ${
                      isDone
                        ? 'bg-[#09090B] border-[#09090B] text-[#A3E635] dark:bg-white dark:border-white dark:text-[#09090B]'
                        : 'bg-white border-[#E4E4E7] text-[#71717A] hover:text-[#09090B] hover:border-[#A3E635] dark:bg-[#09090B] dark:border-white/[0.12] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
                  </button>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => handleDownload(product)}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all shadow-[0_0_16px_rgba(163,230,53,0.2)] ql-focus"
                    >
                      <Download strokeWidth={2} className="h-3.5 w-3.5" />
                      <span>Download File</span>
                    </button>
                  ) : isPending ? (
                    <button
                      type="button"
                      onClick={() => onBuyProduct(product, category.name)}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[#A3E635] bg-[#A3E635]/12 text-[#3F6212] dark:text-[#A3E635] text-xs font-bold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all ql-focus"
                    >
                      <span>View Status</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuyProduct(product, category.name)}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all ql-focus"
                    >
                      <Lock strokeWidth={2} className="h-3 w-3" />
                      <span className="tabular-nums">Buy Now</span>
                      <ArrowRight
                        strokeWidth={2.2}
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      />
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
