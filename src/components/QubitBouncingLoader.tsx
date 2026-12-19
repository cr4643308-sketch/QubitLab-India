import React from 'react';

export type QubitLoaderSize = 'sm' | 'md' | 'lg';
export type QubitLoaderTone = 'lime' | 'dark' | 'white';

interface QubitBouncingLoaderProps {
  size?: QubitLoaderSize;
  tone?: QubitLoaderTone;
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<QubitLoaderSize, { dot: string; gap: string }> = {
  sm: { dot: 'h-[7px] w-[7px]', gap: 'gap-1.5' },
  md: { dot: 'h-[8px] w-[8px]', gap: 'gap-1.5' },
  lg: { dot: 'h-[10px] w-[10px]', gap: 'gap-2' },
};

const TONE_CLASSES: Record<QubitLoaderTone, string> = {
  lime: 'bg-[#A3E635] ring-1 ring-[#65A30D]/25 dark:ring-0 shadow-[0_0_10px_rgba(163,230,53,0.55)]',
  dark: 'bg-[#09090B]',
  white: 'bg-white',
};

const DELAYS = ['0ms', '120ms', '240ms'];

/**
 * Reusable 60fps bouncing dots loader with playful squash-and-stretch.
 * - Use `tone="lime"` on Dark/White surfaces
 * - Use `tone="dark"` inside Lime Green (#A3E635) primary buttons
 */
export function QubitBouncingLoader({
  size = 'md',
  tone = 'lime',
  label = 'Loading',
  className = '',
}: QubitBouncingLoaderProps) {
  const s = SIZE_CLASSES[size];
  const t = TONE_CLASSES[tone];

  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center align-middle ${s.gap} ${className}`}
    >
      {DELAYS.map((delay, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`rounded-full ql-bouncing-dot ${s.dot} ${t}`}
          style={{ animationDelay: delay }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}
