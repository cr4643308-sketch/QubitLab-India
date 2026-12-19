import type React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types/store';

interface ThemeSlideToggleProps {
  theme: ThemeMode;
  onToggle: (origin: { x: number; y: number }) => void;
  disabled?: boolean;
}

export function ThemeSlideToggle({
  theme,
  onToggle,
  disabled = false,
}: ThemeSlideToggleProps) {
  const isDark = theme === 'dark';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // Keyboard activation reports (0, 0) — fall back to toggle button center
    const x =
      e.clientX === 0 && e.clientY === 0 ? rect.left + rect.width / 2 : e.clientX;
    const y =
      e.clientX === 0 && e.clientY === 0 ? rect.top + rect.height / 2 : e.clientY;
    onToggle({ x, y });
  };

  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={!isDark}
      aria-disabled={disabled || undefined}
      aria-label={isDark ? 'Switch to White theme' : 'Switch to Black theme'}
      onClick={handleClick}
      whileTap={{ scale: 0.94 }}
      className={`relative h-9 w-[68px] p-1 rounded-full border flex items-center justify-between shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
        isDark
          ? 'bg-[#09090B] border-white/[0.14]'
          : 'bg-[#F4F4F5] border-[#E4E4E7]'
      }`}
    >
      <span className="w-6 flex items-center justify-center z-0" aria-hidden="true">
        <Moon
          strokeWidth={1.75}
          className={`h-3.5 w-3.5 transition-opacity duration-150 ${
            isDark ? 'opacity-0' : 'opacity-45 text-[#52525B]'
          }`}
        />
      </span>
      <span className="w-6 flex items-center justify-center z-0" aria-hidden="true">
        <Sun
          strokeWidth={1.75}
          className={`h-3.5 w-3.5 transition-opacity duration-150 ${
            isDark ? 'opacity-45 text-[#A1A1AA]' : 'opacity-0'
          }`}
        />
      </span>

      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className={`absolute top-1 h-7 w-7 rounded-full flex items-center justify-center z-10 ${
          isDark
            ? 'left-1 bg-[#A3E635] text-[#09090B]'
            : 'right-1 bg-[#09090B] text-[#A3E635]'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon-icon"
              initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 60, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <Moon strokeWidth={2} className="h-3.5 w-3.5" />
            </motion.span>
          ) : (
            <motion.span
              key="sun-icon"
              initial={{ rotate: 60, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -60, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <Sun strokeWidth={2} className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </motion.button>
  );
}
