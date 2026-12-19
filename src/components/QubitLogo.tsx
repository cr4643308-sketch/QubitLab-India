interface QubitLogoProps {
  variant?: 'default' | 'squircle-3d';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function QubitLogo({
  variant = 'default',
  size = 'md',
  showWordmark = true,
}: QubitLogoProps) {
  const iconDims =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : 'h-9 w-9 rounded-xl';
  const svgDims =
    size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textClass =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[15px]' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`relative inline-flex ${iconDims} items-center justify-center bg-[#09090B] text-white dark:bg-[#A3E635] dark:text-[#09090B] ${
          variant === 'squircle-3d'
            ? 'border border-black/10 dark:border-[#A3E635]/40'
            : 'border border-black/10 dark:border-transparent'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className={svgDims}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="4"
            y="4"
            width="11.5"
            height="11.5"
            rx="2"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <rect
            x="13.5"
            y="13.5"
            width="6.5"
            height="6.5"
            rx="1.5"
            fill="currentColor"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-display ${textClass} font-bold tracking-[-0.03em] text-[#09090B] dark:text-white`}
        >
          Qubit
          <span className="text-[#65A30D] dark:text-[#A3E635]">Lab</span>
        </span>
      )}
    </span>
  );
}
