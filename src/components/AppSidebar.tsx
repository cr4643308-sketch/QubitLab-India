import React, { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Braces,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  HeadphonesIcon,
  Home,
  Layers,
  LogOut,
  X,
} from 'lucide-react';
import { QubitLogo } from './QubitLogo';
import { CATEGORIES, PRODUCTS } from '../data/products';
import { CATEGORY_ICONS, type CategoryLucideIcon } from '../data/categoryIcons';
import type { AppRoute } from '../types/store';

interface AppSidebarProps {
  route: AppRoute;
  collapsed: boolean;
  onToggleCollapse: () => void;
  categoriesExpanded: boolean;
  onToggleCategories: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (route: AppRoute) => void;
  activeUser: string | null;
  onLogout: () => void;
}

const PRIMARY_LINKS: {
  page: 'home' | 'pricing' | 'code-lab' | 'ai-solver' | 'support';
  label: string;
  icon: CategoryLucideIcon;
  badge?: string;
}[] = [
  { page: 'home', label: 'Home', icon: Home },
  { page: 'pricing', label: 'Pricing', icon: CreditCard },
  { page: 'code-lab', label: 'Code Lab', icon: Code2 },
  { page: 'ai-solver', label: 'AI Doubt Solver', icon: Bot, badge: 'NEW' },
  { page: 'support', label: 'Support', icon: HeadphonesIcon },
];

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025,
      delayChildren: 0.02,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export function AppSidebar({
  route,
  collapsed,
  onToggleCollapse,
  categoriesExpanded,
  onToggleCategories,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  activeUser,
  onLogout,
}: AppSidebarProps) {
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const product of PRODUCTS) {
      counts[product.categoryId] = (counts[product.categoryId] ?? 0) + 1;
    }
    return counts;
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (next: AppRoute, isMobile: boolean) => {
    onNavigate(next);
    if (isMobile) onCloseMobile();
  };

  const renderContent = (isMobile: boolean) => {
    const isRail = !isMobile && collapsed;
    const prefix = isMobile ? 'mobile' : 'desktop';

    return (
      <div className="flex flex-col h-full">
        {/* Sidebar Header */}
        <div
          className={`relative h-14 px-4 flex items-center border-b border-[#E4E4E7] dark:border-white/[0.06] shrink-0 ${
            isRail ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect({ page: 'home' }, isMobile)}
            className="cursor-pointer rounded-lg ql-focus"
            aria-label="QubitLab Home"
          >
            {isRail ? (
              <QubitLogo size="sm" showWordmark={false} />
            ) : (
              <QubitLogo size="sm" />
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="h-8 w-8 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] text-[#52525B] dark:text-[#D4D4D8] hover:text-[#09090B] dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X strokeWidth={1.75} className="h-4 w-4" />
            </button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`h-7 w-7 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white hover:border-[#A3E635] flex items-center justify-center cursor-pointer transition-colors ql-focus ${
                collapsed ? 'absolute -right-3.5 top-3.5 shadow-sm' : ''
              }`}
            >
              {collapsed ? (
                <ChevronRight strokeWidth={1.75} className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft strokeWidth={1.75} className="h-3.5 w-3.5" />
              )}
            </motion.button>
          )}
        </div>

        {/* Scrollable Navigation + 15 Categories */}
        <nav
          className="flex-1 overflow-y-auto p-3 space-y-1 ql-scroll"
          aria-label="Sidebar navigation"
        >
          {/* Main Navigation Links */}
          {PRIMARY_LINKS.map((item) => {
            const Icon = item.icon;
            const active = route.page === item.page;

            return (
              <motion.button
                key={item.page}
                type="button"
                whileHover={isRail ? { scale: 1.04 } : { x: 3 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                onClick={() => handleSelect({ page: item.page }, isMobile)}
                title={isRail ? item.label : undefined}
                className={`group relative w-full h-10 px-2.5 rounded-xl flex items-center ${
                  isRail ? 'justify-center' : 'justify-between gap-2'
                } text-[13.5px] transition-colors duration-150 cursor-pointer ql-focus`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId={`${prefix}-activeNavPill`}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-xl bg-[#F7FEE7] dark:bg-[#A3E635]/[0.12] border border-[#A3E635] dark:border-[#A3E635]/45 shadow-[0_0_20px_rgba(163,230,53,0.12)] dark:shadow-[0_0_22px_rgba(163,230,53,0.16)]"
                    />
                    <motion.span
                      layoutId={`${prefix}-activeLeftBar`}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#65A30D] dark:bg-[#A3E635] shadow-[0_0_10px_rgba(163,230,53,0.7)]"
                    />
                  </>
                )}

                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <span
                    className={`relative h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                      active
                        ? 'bg-[#A3E635]/20 dark:bg-[#A3E635]/15'
                        : 'bg-transparent'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-lg blur-md bg-[#A3E635]/35 dark:bg-[#A3E635]/30"
                      />
                    )}
                    <Icon
                      strokeWidth={1.75}
                      className={`relative h-[17px] w-[17px] transition-colors duration-150 ${
                        active
                          ? 'text-[#3F6212] dark:text-[#A3E635]'
                          : 'text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#3F6212] dark:group-hover:text-[#A3E635]'
                      }`}
                    />
                  </span>
                  {!isRail && (
                    <span
                      className={`truncate transition-colors duration-150 ${
                        active
                          ? 'text-[#09090B] dark:text-white font-semibold'
                          : 'text-[#52525B] dark:text-[#A1A1AA] font-medium group-hover:text-[#09090B] dark:group-hover:text-white'
                      }`}
                    >
                      {item.label}
                    </span>
                  )}
                </span>

                {!isRail && item.badge && (
                  <span className="relative z-10 px-2 py-0.5 rounded-full bg-[#A3E635] text-[#09090B] font-mono text-[9.5px] font-bold shrink-0">
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}

          {/* Subtle Divider */}
          <div
            className="my-3 h-px bg-[#E4E4E7] dark:bg-white/[0.06]"
            aria-hidden="true"
          />

          {/* Categories Accordion Trigger */}
          <button
            type="button"
            onClick={() => {
              if (isRail) {
                onToggleCollapse();
                if (!categoriesExpanded) onToggleCategories();
              } else {
                onToggleCategories();
              }
            }}
            title={isRail ? 'Categories (15)' : undefined}
            aria-expanded={!isRail && categoriesExpanded}
            className={`group relative w-full h-10 px-2.5 rounded-xl flex items-center ${
              isRail ? 'justify-center' : 'justify-between gap-2'
            } text-[13.5px] font-semibold transition-colors duration-150 cursor-pointer ql-focus ${
              route.page === 'category'
                ? 'text-[#09090B] dark:text-white'
                : 'text-[#09090B] dark:text-[#D4D4D8] hover:bg-[#F4F4F5] dark:hover:bg-white/[0.04]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0">
                <Layers
                  strokeWidth={1.75}
                  className={`h-[17px] w-[17px] transition-colors ${
                    route.page === 'category'
                      ? 'text-[#3F6212] dark:text-[#A3E635]'
                      : 'text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#3F6212] dark:group-hover:text-[#A3E635]'
                  }`}
                />
              </span>
              {!isRail && <span className="truncate">Categories</span>}
            </span>
            {!isRail && (
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="h-5 min-w-5 px-1.5 rounded-full border border-[#E4E4E7] dark:border-white/[0.12] bg-[#F4F4F5] dark:bg-white/[0.04] font-mono text-[10px] font-medium text-[#52525B] dark:text-[#A1A1AA] tabular-nums inline-flex items-center justify-center">
                  15
                </span>
                <motion.span
                  animate={{ rotate: categoriesExpanded ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                >
                  <ChevronDown
                    strokeWidth={1.75}
                    className="h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]"
                  />
                </motion.span>
              </span>
            )}
          </button>

          {/* 15 Unique-Icon Categories List */}
          <AnimatePresence initial={false}>
            {!isRail && categoriesExpanded && (
              <motion.div
                key="categories-accordion"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="pt-1 pb-2 pl-1 space-y-0.5"
                >
                  {CATEGORIES.map((cat) => {
                    const active =
                      route.page === 'category' && route.categoryId === cat.id;
                    const Icon = CATEGORY_ICONS[cat.id] ?? Braces;
                    const count = categoryCounts[cat.id] ?? 0;

                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        variants={itemVariants}
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        onClick={() =>
                          handleSelect(
                            { page: 'category', categoryId: cat.id },
                            isMobile
                          )
                        }
                        className={`group relative w-full py-1.5 pl-2 pr-2 rounded-xl flex items-center justify-between gap-2 text-left text-[12.5px] transition-colors duration-150 cursor-pointer ql-focus ${
                          active
                            ? 'text-[#09090B] dark:text-white font-semibold'
                            : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <>
                            <motion.span
                              layoutId={`${prefix}-activeNavPill`}
                              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                              className="absolute inset-0 rounded-xl bg-[#F7FEE7] dark:bg-[#A3E635]/[0.12] border border-[#A3E635] dark:border-[#A3E635]/45 shadow-[0_0_20px_rgba(163,230,53,0.12)] dark:shadow-[0_0_22px_rgba(163,230,53,0.16)]"
                            />
                            <motion.span
                              layoutId={`${prefix}-activeLeftBar`}
                              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#65A30D] dark:bg-[#A3E635] shadow-[0_0_10px_rgba(163,230,53,0.7)]"
                            />
                          </>
                        )}

                        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                          <span
                            className={`relative h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 transition-all duration-150 group-hover:scale-[1.12] ${
                              active
                                ? 'bg-[#A3E635]/20 border-[#A3E635]/60 dark:bg-[#A3E635]/15 dark:border-[#A3E635]/45'
                                : 'bg-[#F4F4F5] border-[#E4E4E7] group-hover:border-[#65A30D]/50 dark:bg-white/[0.04] dark:border-white/[0.08] dark:group-hover:border-[#A3E635]/45'
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-lg blur-md bg-[#A3E635]/35 dark:bg-[#A3E635]/30"
                              />
                            )}
                            <Icon
                              strokeWidth={1.75}
                              className={`relative h-[18px] w-[18px] transition-colors duration-150 ${
                                active
                                  ? 'text-[#3F6212] dark:text-[#A3E635]'
                                  : 'text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#3F6212] dark:group-hover:text-[#A3E635]'
                              }`}
                            />
                          </span>
                          <span className="truncate leading-tight">{cat.name}</span>
                        </span>

                        <span className="relative z-10 flex items-center shrink-0">
                          <span
                            className={`h-5 min-w-5 px-1.5 rounded-full border font-mono text-[10px] tabular-nums inline-flex items-center justify-center transition-all duration-150 group-hover:opacity-0 group-hover:scale-75 ${
                              active
                                ? 'border-[#A3E635] bg-[#A3E635]/20 text-[#09090B] dark:text-[#A3E635] font-semibold'
                                : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-[#A1A1AA]'
                            }`}
                          >
                            {count}
                          </span>
                          <ChevronRight
                            strokeWidth={2}
                            className="absolute right-0.5 h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635] opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0"
                          />
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>

        {/* Pinned Footer Auth Button */}
        <div className="p-3 border-t border-[#E4E4E7] dark:border-white/[0.06] shrink-0">
          {activeUser ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                if (isMobile) onCloseMobile();
              }}
              title={isRail ? `Sign out (${activeUser})` : undefined}
              className={`w-full h-9 px-3 rounded-xl flex items-center ${
                isRail ? 'justify-center' : 'justify-between gap-2'
              } text-xs font-medium text-[#52525B] dark:text-[#D4D4D8] hover:text-[#09090B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-white/[0.06] transition-colors cursor-pointer`}
            >
              {!isRail && <span className="truncate">{activeUser}</span>}
              <LogOut strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect({ page: 'login' }, isMobile)}
              className={`w-full h-9 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer ql-focus ${
                isRail ? 'px-0' : 'px-3 gap-1.5'
              }`}
            >
              {isRail ? (
                <ArrowRight strokeWidth={2.2} className="h-3.5 w-3.5" />
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight strokeWidth={2.2} className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <motion.aside
        layout
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className={`relative hidden lg:flex flex-col shrink-0 h-[calc(100vh-2rem)] sticky top-4 rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[282px]'
        }`}
      >
        {renderContent(false)}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/65 flex"
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: -296 }}
              animate={{ x: 0 }}
              exit={{ x: -296 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[288px] h-full bg-white dark:bg-[#111114] border-r border-[#E4E4E7] dark:border-white/[0.08]"
            >
              {renderContent(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
