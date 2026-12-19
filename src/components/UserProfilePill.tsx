import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  LogOut,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
} from 'lucide-react';
import type { AppRoute, ThemeMode, UserProfile } from '../types/store';

interface UserProfilePillProps {
  user: UserProfile;
  purchasedCount: number;
  theme: ThemeMode;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

export function UserProfilePill({
  user,
  purchasedCount,
  theme,
  onNavigate,
  onLogout,
}: UserProfilePillProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const initials = (user.webShownName || user.username)
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] hover:border-[#A3E635] text-xs transition-colors cursor-pointer max-w-[190px]"
      >
        <span className="h-6 w-6 rounded-full bg-[#A3E635] text-[#09090B] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
          {initials}
        </span>
        <span className="font-semibold text-[#09090B] dark:text-white truncate hidden sm:inline">
          {user.webShownName}
        </span>
        <ChevronDown
          strokeWidth={2}
          className={`h-3.5 w-3.5 text-[#71717A] transition-transform duration-150 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            role="menu"
            className="absolute right-0 mt-2 w-60 rounded-3xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] ql-floating-modal p-2 z-50"
          >
            <div className="px-3 py-2.5 border-b border-[#E4E4E7] dark:border-white/[0.08]">
              <p className="text-sm font-bold text-[#09090B] dark:text-white truncate">
                {user.webShownName}
              </p>
              <p className="font-mono text-[11px] text-[#3F6212] dark:text-[#A3E635] truncate">
                @{user.username}
              </p>
              {(user.email || user.phone) && (
                <p className="text-[10px] text-[#52525B] dark:text-[#A1A1AA] truncate mt-0.5">
                  {user.email || user.phone}
                </p>
              )}
            </div>

            <div className="py-1.5 space-y-0.5 text-xs">
              <div className="px-3 py-2 rounded-xl flex items-center justify-between text-[#52525B] dark:text-[#D4D4D8]">
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag strokeWidth={1.75} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
                  <span>My Purchases</span>
                </span>
                <span className="font-mono font-bold text-[#09090B] dark:text-white tabular-nums">
                  {purchasedCount}
                </span>
              </div>

              <div className="px-3 py-2 rounded-xl flex items-center justify-between text-[#52525B] dark:text-[#D4D4D8]">
                <span className="inline-flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Moon strokeWidth={1.75} className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
                  ) : (
                    <Sun strokeWidth={1.75} className="h-3.5 w-3.5 text-[#3F6212]" aria-hidden="true" />
                  )}
                  <span>Saved Theme</span>
                </span>
                <span className="font-mono text-[11px] capitalize text-[#09090B] dark:text-white">
                  {theme}
                </span>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate({ page: 'admin-payments' });
                }}
                className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-[#52525B] dark:text-[#D4D4D8] hover:bg-[#F4F4F5] dark:hover:bg-white/[0.06] hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus"
              >
                <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Payments</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate({ page: 'delete-data' });
                }}
                className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-[#52525B] dark:text-[#D4D4D8] hover:bg-[#F4F4F5] dark:hover:bg-white/[0.06] hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus"
              >
                <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete My Data</span>
              </button>
            </div>

            <div className="pt-1 border-t border-[#E4E4E7] dark:border-white/[0.08]">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
              >
                <LogOut strokeWidth={1.8} className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
