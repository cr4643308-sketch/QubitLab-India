import { useId } from 'react';

interface QubitLogoProps {
  variant?: 'default' | 'squircle-3d';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function QubitLogo({
  size = 'md',
  showWordmark = true,
}: QubitLogoProps) {
  const uid = useId().replace(/:/g, '');
  const limeGradId = `qlMiniLime-${uid}`;
  const pinGradId = `qlMiniPin-${uid}`;

  // Crisp 32x32 (mobile) -> 34x34 (desktop) badge for sm navbar/sidebar usage
  const iconDims =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'sm'
      ? 'h-8 w-8 sm:h-[34px] sm:w-[34px] rounded-[10px]'
      : 'h-9 w-9 rounded-[11px]';

  const svgDims =
    size === 'lg'
      ? 'h-10 w-10'
      : size === 'sm'
      ? 'h-[24px] w-[24px] sm:h-[26px] sm:w-[26px]'
      : 'h-7 w-7';

  const textClass =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[15px]' : 'text-lg';

  return (
    <span className="group/logo inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`relative inline-flex ${iconDims} items-center justify-center bg-[#09090B] border border-[#A3E635]/45 ql-logo-breathe transition-transform duration-200 ease-out group-hover/logo:scale-110 group-hover/logo:[transform:perspective(220px)_rotateX(8deg)_rotateY(-10deg)_scale(1.1)] will-change-transform`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 120 120"
          className={`${svgDims} overflow-visible drop-shadow-[0_0_5px_rgba(163,230,53,0.5)]`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id={limeGradId}
              x1="18"
              y1="14"
              x2="104"
              y2="108"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#ECFCCB" />
              <stop offset="30%" stopColor="#BEF264" />
              <stop offset="70%" stopColor="#A3E635" />
              <stop offset="100%" stopColor="#65A30D" />
            </linearGradient>

            <linearGradient
              id={pinGradId}
              x1="62"
              y1="30"
              x2="36"
              y2="62"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#D9F99D" />
              <stop offset="100%" stopColor="#A3E635" />
            </linearGradient>
          </defs>

          {/* Top-right connector arc */}
          <path
            d="M66 36 C74 39, 80 43, 83 48"
            stroke="#FFFFFF"
            strokeWidth="8.5"
            strokeLinecap="round"
          />

          {/* Left face '<' code bracket */}
          <path
            d="M50 61 L36 69 L50 77"
            stroke="#FFFFFF"
            strokeWidth="8.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right face ']' closing code bracket */}
          <path
            d="M68 57 L81 64 L81 78 L68 85"
            stroke="#FFFFFF"
            strokeWidth="8.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Outer isometric hexagon-cube frame — bold clean stroke for small sizes */}
          <path
            d="M60 14 L96 34.5 C99 36.2 101 39.5 101 43 V77 C101 80.5 99 83.8 96 85.5 L64 103.8 C61.5 105.2 58.5 105.2 56 103.8 L24 85.5 C21 83.8 19 80.5 19 77 V43 C19 39.5 21 36.2 24 34.5 L56 16.2 C57.2 15.5 58.6 14.8 60 14 Z"
            stroke={`url(#${limeGradId})`}
            strokeWidth="9.5"
            strokeLinejoin="round"
          />

          {/* Inner Y-axis isometric edges */}
          <path
            d="M21 38 L60 60 L99 38 M60 60 V104"
            stroke={`url(#${limeGradId})`}
            strokeWidth="8.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Top-face circuit-node pin */}
          <path
            d="M60 35 L43 52 C40.5 54.5 39 57.5 39 60.5"
            stroke={`url(#${pinGradId})`}
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="35" r="8.6" fill={`url(#${pinGradId})`} />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-display ${textClass} font-bold tracking-[-0.03em] text-[#09090B] dark:text-white`}
        >
          Qubit
          <span className="text-[#3F6212] dark:text-[#A3E635]">Lab</span>
        </span>
      )}
    </span>
  );
}
