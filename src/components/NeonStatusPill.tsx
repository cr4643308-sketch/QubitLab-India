import type { NeonStatusVariant } from '../types/store';

interface NeonStatusPillProps {
  variant: NeonStatusVariant;
  label: string;
  size?: 'xs' | 'sm';
}

const VARIANT_STYLES: Record<NeonStatusVariant, string> = {
  done:
    'bg-[#A3E635] border-[#A3E635] text-[#09090B] font-bold',
  hot:
    'bg-[#A3E635] border-[#A3E635] text-[#09090B] font-bold',
  review:
    'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] dark:bg-white/[0.06] dark:border-white/[0.16] dark:text-[#D4D4D8] font-medium',
  'in-progress':
    'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] dark:bg-white/[0.06] dark:border-white/[0.14] dark:text-[#D4D4D8] font-medium',
  todo:
    'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] dark:bg-white/[0.06] dark:border-white/[0.14] dark:text-[#D4D4D8] font-medium',
  customizable:
    'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] dark:bg-white/[0.06] dark:border-white/[0.14] dark:text-[#D4D4D8] font-medium',
  archived:
    'bg-transparent border-[#E4E4E7] text-[#52525B] dark:border-white/[0.12] dark:text-[#A1A1AA] font-medium',
};

export function NeonStatusPill({
  variant,
  label,
  size = 'xs',
}: NeonStatusPillProps) {
  const styles = VARIANT_STYLES[variant];
  const sizeClass =
    size === 'sm' ? 'px-3 py-1 text-[11px]' : 'px-2.5 py-0.5 text-[10.5px]';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors duration-150 ${sizeClass} ${styles}`}
    >
      {label}
    </span>
  );
}
