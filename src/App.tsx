import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Menu } from 'lucide-react';
import { AppSidebar } from './components/AppSidebar';
import { QubitLogo } from './components/QubitLogo';
import { ThemeSlideToggle } from './components/ThemeSlideToggle';
import { HomePage } from './components/HomePage';
import { CategoryPage } from './components/CategoryPage';
import { PricingSection } from './components/PricingSection';
import { CodeRunnerApp } from './components/CodeRunnerApp';
import { AiDoubtSolver } from './components/AiDoubtSolver';
import { SupportPage } from './components/SupportPage';
import { LoginGate } from './components/LoginGate';
import { DownloadModal } from './components/DownloadModal';
import { UpiCheckoutModal } from './components/UpiCheckoutModal';
import { CATEGORY_MAP } from './data/products';
import type { AppRoute, DownloadTask, Product, ThemeMode } from './types/store';
import {
  getActiveSession,
  getSavedProgress,
  logoutUser,
  saveProgress,
} from './utils/auth';
import {
  fetchServerPurchases,
  verifyDownloadAuthorized,
} from './utils/purchases';
import { applyTheme, loadTheme } from './utils/theme';
import { runBubblyThemeTransition } from './utils/bubblyThemeTransition';

function parseHashToRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  if (raw === '/' || raw === '') return { page: 'home' };
  if (raw === '/pricing') return { page: 'pricing' };
  if (raw === '/code-lab') return { page: 'code-lab' };
  if (raw === '/ai-solver') return { page: 'ai-solver' };
  if (raw === '/support') return { page: 'support' };
  if (raw === '/login') return { page: 'login' };
  if (raw.startsWith('/category/')) {
    const id = raw.replace('/category/', '').trim();
    if (id && CATEGORY_MAP[id]) {
      return { page: 'category', categoryId: id };
    }
  }
  return { page: 'home' };
}

function routeToHash(route: AppRoute): string {
  if (route.page === 'category') return `#/category/${route.categoryId}`;
  if (route.page === 'home') return '#/';
  return `#/${route.page}`;
}

function getRouteKey(route: AppRoute): string {
  return route.page === 'category' ? `category-${route.categoryId}` : route.page;
}

function getRouteTitle(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return 'Overview';
    case 'pricing':
      return 'Pricing';
    case 'code-lab':
      return 'Code Lab';
    case 'ai-solver':
      return 'AI Doubt Solver';
    case 'support':
      return 'Support';
    case 'login':
      return 'Sign in';
    case 'category':
      return CATEGORY_MAP[route.categoryId]?.name ?? 'Category';
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [categoriesExpanded, setCategoriesExpanded] = useState(
    () => parseHashToRoute().page === 'category'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<string | null>(() =>
    getActiveSession()
  );
  const [progressMap, setProgressMap] = useState<Record<string, boolean>>(() =>
    getSavedProgress(getActiveSession() ?? 'guest')
  );
  const [downloadTask, setDownloadTask] = useState<DownloadTask | null>(null);
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [checkoutState, setCheckoutState] = useState<{
    product: Product;
    categoryName: string;
  } | null>(null);
  const isThemeTransitioningRef = useRef(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashToRoute();
      setRoute(next);
      if (next.page === 'category') setCategoriesExpanded(true);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    if (next.page === 'category') {
      setCategoriesExpanded(true);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleToggleTheme = useCallback(
    async (origin: { x: number; y: number }) => {
      if (isThemeTransitioningRef.current) return;
      isThemeTransitioningRef.current = true;
      const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
      try {
        await runBubblyThemeTransition({
          originX: origin.x,
          originY: origin.y,
          nextTheme,
          durationMs: 1800,
          applyDomTheme: () => {
            applyTheme(nextTheme);
            setTheme(nextTheme);
          },
        });
      } finally {
        isThemeTransitioningRef.current = false;
      }
    },
    [theme]
  );

  const handleCloseDownload = useCallback(() => {
    setDownloadTask(null);
  }, []);

  const handleCloseCheckout = useCallback(() => {
    setCheckoutState(null);
  }, []);

  const handleBuyProduct = useCallback((product: Product, categoryName: string) => {
    setCheckoutState({ product, categoryName });
  }, []);

  const handleExploreCategories = () => {
    const isDesktop = window.innerWidth >= 1024;
    if (isDesktop) {
      setSidebarCollapsed(false);
      setCategoriesExpanded(true);
    } else {
      setCategoriesExpanded(true);
      setMobileMenuOpen(true);
    }
  };

  const handleToggleProgress = (productId: string) => {
    const owner = activeUser ?? 'guest';
    setProgressMap((prev) => {
      const next = { ...prev, [productId]: !prev[productId] };
      saveProgress(owner, next);
      return next;
    });
  };

  const handleAuthenticated = async (username: string) => {
    setActiveUser(username);
    setProgressMap(getSavedProgress(username));
    const owned = await fetchServerPurchases();
    setPurchasedIds(owned);
    navigate({ page: 'home' });
  };

  const handleLogout = async () => {
    await logoutUser();
    setActiveUser(null);
    setPurchasedIds([]);
    setProgressMap(getSavedProgress('guest'));
    navigate({ page: 'login' });
  };

  const handleAuthorizedDownload = useCallback(async (task: DownloadTask) => {
    if (task.product) {
      const ok = await verifyDownloadAuthorized(task.product.id);
      if (!ok) {
        setCheckoutState({
          product: task.product,
          categoryName: task.categoryName ?? '',
        });
        return;
      }
    }
    setDownloadTask(task);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full bg-white text-[#09090B] dark:bg-[#09090B] dark:text-white flex p-2 sm:p-4 gap-4 transition-colors duration-200">
        {/* Collapsible Sidebar (15 categories live here) */}
        <AppSidebar
          route={route}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          categoriesExpanded={categoriesExpanded}
          onToggleCategories={() => setCategoriesExpanded((v) => !v)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onNavigate={navigate}
          activeUser={activeUser}
          onLogout={handleLogout}
        />

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Clean Top Bar */}
          <header className="sticky top-4 z-30 h-14 px-4 sm:px-5 rounded-2xl bg-[#FAFAFA]/95 dark:bg-[#111114]/95 border border-[#E4E4E7] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex items-center justify-between gap-4 transition-colors duration-200">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden h-9 w-9 rounded-xl bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] flex items-center justify-center text-[#09090B] dark:text-white cursor-pointer shrink-0 active:scale-[0.98] transition-transform"
              >
                <Menu strokeWidth={1.75} className="h-4 w-4" />
              </button>

              <div className="lg:hidden shrink-0">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="cursor-pointer ql-focus rounded-lg"
                >
                  <QubitLogo size="sm" />
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] truncate">
                <span className="font-semibold text-[#09090B] dark:text-white">
                  QubitLab
                </span>
                <span aria-hidden="true" className="text-[#A1A1AA] dark:text-white/25">
                  /
                </span>
                <span className="truncate text-[#52525B] dark:text-[#D4D4D8]">
                  {getRouteTitle(route)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <ThemeSlideToggle theme={theme} onToggle={handleToggleTheme} />

              {!activeUser ? (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="hidden sm:inline-flex items-center h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all ql-focus"
                >
                  Login
                </button>
              ) : (
                <span className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-full bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.14] text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] max-w-[148px] truncate">
                  {activeUser}
                </span>
              )}
            </div>
          </header>

          {/* Route Views */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={getRouteKey(route)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {route.page === 'home' && (
                  <HomePage
                    onNavigate={navigate}
                    onExploreCategories={handleExploreCategories}
                  />
                )}

                {route.page === 'category' && (
                  <CategoryPage
                    categoryId={route.categoryId}
                    progressMap={progressMap}
                    purchasedIds={purchasedIds}
                    onToggleProgress={handleToggleProgress}
                    onBuyProduct={handleBuyProduct}
                    onBackHome={() => navigate({ page: 'home' })}
                    onTriggerDownload={handleAuthorizedDownload}
                  />
                )}

                {route.page === 'pricing' && (
                  <PricingSection
                    onSelectPlan={() => navigate({ page: 'login' })}
                  />
                )}

                {route.page === 'code-lab' && <CodeRunnerApp theme={theme} />}

                {route.page === 'ai-solver' && <AiDoubtSolver />}

                {route.page === 'support' && (
                  <SupportPage activeUser={activeUser} />
                )}

                {route.page === 'login' && (
                  <LoginGate onAuthenticated={handleAuthenticated} />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Quiet Grounded Footer */}
          <footer className="mt-auto px-5 py-4 rounded-2xl border border-[#E4E4E7] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#111114] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <span>© 2027 QubitLab · Built in India for students and developers.</span>
            <span className="font-mono tabular-nums">
              Launching 1 Jan 2027 · PhonePe, Paytm, GPay &amp; UPI
            </span>
          </footer>
        </div>

        {/* File Download Modal */}
        <DownloadModal
          task={downloadTask}
          onClose={handleCloseDownload}
        />

        {/* UPI Checkout Modal */}
        <UpiCheckoutModal
          product={checkoutState?.product ?? null}
          categoryName={checkoutState?.categoryName ?? ''}
          isAuthenticated={Boolean(activeUser)}
          onRequireSignIn={() => navigate({ page: 'login' })}
          onClose={handleCloseCheckout}
          onPaymentSuccess={(updatedIds) => {
            setPurchasedIds(updatedIds);
          }}
        />
      </div>
    </MotionConfig>
  );
}
