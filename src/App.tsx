import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Menu } from 'lucide-react';
import { AppSidebar } from './components/AppSidebar';
import { QubitLogo } from './components/QubitLogo';
import { ThemeSlideToggle } from './components/ThemeSlideToggle';
import { UserProfilePill } from './components/UserProfilePill';
import { NavbarSpotlightSearch } from './components/NavbarSpotlightSearch';
import { QubitBouncingLoader } from './components/QubitBouncingLoader';
import { HomePage } from './components/HomePage';
import { CategoryPage } from './components/CategoryPage';
import { PricingSection } from './components/PricingSection';
import { CodeRunnerApp } from './components/CodeRunnerApp';
import { AiDoubtSolver } from './components/AiDoubtSolver';
import { SupportPage } from './components/SupportPage';
import { LoginGate } from './components/LoginGate';
import { DownloadModal } from './components/DownloadModal';
import { UpiCheckoutModal } from './components/UpiCheckoutModal';
import { AdminPaymentsPage } from './components/AdminPaymentsPage';
import { NotFoundPage } from './components/NotFoundPage';
import { PrivacyPage } from './components/PrivacyPage';
import { TermsPage } from './components/TermsPage';
import { RefundPolicyPage } from './components/RefundPolicyPage';
import { CookiePolicyPage } from './components/CookiePolicyPage';
import { DeleteDataPage } from './components/DeleteDataPage';
import { ThankYouPage } from './components/ThankYouPage';
import { CookieBanner } from './components/CookieBanner';
import { ConsentGateModal } from './components/ConsentGateModal';
import { CATEGORY_MAP } from './data/products';
import { usePageMeta } from './hooks/usePageMeta';
import { trackPageView } from './utils/analytics';
import { buildTrialFilename } from './utils/generateTrialImage';
import type {
  AppRoute,
  DownloadTask,
  Product,
  ThankYouData,
  ThemeMode,
  UpiOrder,
  UserProfile,
} from './types/store';
import {
  getCachedPurchasedItems,
  getSavedProgress,
  hydrateSessionFromServer,
  loadCachedUserProfile,
  logoutUser,
  saveCachedPurchasedItems,
  saveCachedUserProfile,
  saveProgress,
} from './utils/auth';
import { verifyDownloadAuthorized } from './utils/purchases';
import { applyTheme, loadTheme } from './utils/theme';
import { runBubblyThemeTransition } from './utils/bubblyThemeTransition';
import {
  hasAcceptedLegalGate,
  setStoredConsent,
  subscribeToConsentChanges,
  type ConsentChoice,
} from './utils/consent';

function parseHashToRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  if (raw === '/' || raw === '') return { page: 'home' };
  if (raw === '/pricing') return { page: 'pricing' };
  if (raw === '/code-lab') return { page: 'code-lab' };
  if (raw === '/ai-solver') return { page: 'ai-solver' };
  if (raw === '/support') return { page: 'support' };
  if (raw === '/login' || raw === '/signup') return { page: 'login' };
  if (raw === '/privacy') return { page: 'privacy' };
  if (raw === '/terms') return { page: 'terms' };
  if (raw === '/refund-policy') return { page: 'refund-policy' };
  if (raw === '/cookie-policy') return { page: 'cookie-policy' };
  if (raw === '/account/delete-data' || raw === '/delete-data') return { page: 'delete-data' };
  if (raw === '/thank-you') return { page: 'thank-you' };
  if (raw === '/admin/payments') return { page: 'admin-payments' };
  if (raw === '/404') return { page: 'not-found' };
  if (raw.startsWith('/category/')) {
    const id = raw.replace('/category/', '').trim();
    if (id && CATEGORY_MAP[id]) {
      return { page: 'category', categoryId: id };
    }
    return { page: 'not-found' };
  }
  return { page: 'not-found' };
}

function routeToHash(route: AppRoute): string {
  if (route.page === 'category') return `#/category/${route.categoryId}`;
  if (route.page === 'home') return '#/';
  if (route.page === 'admin-payments') return '#/admin/payments';
  if (route.page === 'delete-data') return '#/account/delete-data';
  if (route.page === 'not-found') return '#/404';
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
    case 'privacy':
      return 'Privacy Policy';
    case 'terms':
      return 'Terms of Service';
    case 'refund-policy':
      return 'Refund Policy';
    case 'cookie-policy':
      return 'Cookie Policy';
    case 'delete-data':
      return 'Delete Account & Data';
    case 'thank-you':
      return 'Thank You';
    case 'admin-payments':
      return 'Admin Payments';
    case 'not-found':
      return '404 Not Found';
    case 'category':
      return CATEGORY_MAP[route.categoryId]?.name ?? 'Category';
  }
}

export default function App() {
  // Instant zero-flicker profile hydration from localStorage snapshot
  const initialUser = useMemo(() => loadCachedUserProfile(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [categoriesExpanded, setCategoriesExpanded] = useState(
    () => parseHashToRoute().page === 'category'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(initialUser);
  const [progressMap, setProgressMap] = useState<Record<string, boolean>>(() =>
    getSavedProgress(initialUser?.username ?? 'guest')
  );
  const [downloadTask, setDownloadTask] = useState<DownloadTask | null>(null);
  const [purchasedIds, setPurchasedIds] = useState<string[]>(() =>
    initialUser ? getCachedPurchasedItems(initialUser.id) : []
  );
  const [myOrders, setMyOrders] = useState<UpiOrder[]>([]);
  const [checkoutState, setCheckoutState] = useState<{
    product: Product;
    categoryName: string;
  } | null>(null);
  const [thankYouData, setThankYouData] = useState<ThankYouData | null>(null);
  const [aiPrefill, setAiPrefill] = useState<{ text: string; seq: number } | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [consentGateOpen, setConsentGateOpen] = useState<boolean>(
    () => !hasAcceptedLegalGate()
  );
  const isThemeTransitioningRef = useRef(false);
  const routeLoaderTimerRef = useRef<number | null>(null);

  // Keep floating legal consent gate synchronized across tabs and Cookie Policy reset button
  useEffect(() => {
    setConsentGateOpen(!hasAcceptedLegalGate());
    return subscribeToConsentChanges((record) => {
      setConsentGateOpen(!(record?.legalAccepted === true));
    });
  }, []);

  const handleAcceptLegalGate = useCallback(
    (choice: ConsentChoice) => {
      setStoredConsent(choice, true);
      setConsentGateOpen(false);
      if (currentUser) {
        saveCachedUserProfile({ ...currentUser, purchasedItems: purchasedIds });
      }
    },
    [currentUser, purchasedIds]
  );

  // Sync dynamic SEO meta title, description, OG/Twitter tags, and canonical URL
  usePageMeta(route);

  useEffect(() => {
    trackPageView(routeToHash(route));
  }, [route]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Verify persistent HttpOnly session cookie with server on app boot
  useEffect(() => {
    let cancelled = false;
    hydrateSessionFromServer().then((session) => {
      if (cancelled) return;
      setCurrentUser(session.user);
      setPurchasedIds(session.purchasedIds);
      setMyOrders(session.orders);
      if (session.user) {
        setProgressMap(getSavedProgress(session.user.username));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
    setIsRouteLoading(true);
    if (routeLoaderTimerRef.current) window.clearTimeout(routeLoaderTimerRef.current);
    routeLoaderTimerRef.current = window.setTimeout(() => {
      setIsRouteLoading(false);
    }, 260);
    setRoute(next);
    if (next.page === 'category') {
      setCategoriesExpanded(true);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleAskAiFromSearch = useCallback(
    (query: string) => {
      const clean = query.trim();
      if (!clean) return;
      setAiPrefill((prev) => ({ text: clean, seq: (prev?.seq ?? 0) + 1 }));
      navigate({ page: 'ai-solver' });
    },
    [navigate]
  );

  useEffect(() => {
    return () => {
      if (routeLoaderTimerRef.current) window.clearTimeout(routeLoaderTimerRef.current);
    };
  }, []);

  // Redirect already-logged-in users away from /login or /signup straight to Home
  useEffect(() => {
    if (currentUser && route.page === 'login') {
      navigate({ page: 'home' });
    }
  }, [currentUser, route.page, navigate]);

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
    const owner = currentUser?.username ?? 'guest';
    setProgressMap((prev) => {
      const next = { ...prev, [productId]: !prev[productId] };
      saveProgress(owner, next);
      return next;
    });
  };

  const handleAuthenticated = (
    user: UserProfile,
    ownedIds: string[],
    isSignup: boolean
  ) => {
    setCurrentUser(user);
    setPurchasedIds(ownedIds);
    setProgressMap(getSavedProgress(user.username));
    saveCachedUserProfile({ ...user, purchasedItems: ownedIds });
    saveCachedPurchasedItems(user.id, ownedIds);

    if (isSignup) {
      setThankYouData({
        kind: 'signup',
        title: `Welcome, ${user.webShownName}!`,
        subtitle:
          'Your QubitLab account is verified and kept signed in automatically. Explore all 15 vaults or ask QubitAI any doubt.',
        username: user.username,
        webShownName: user.webShownName,
      });
      navigate({ page: 'thank-you' });
      return;
    }
    navigate({ page: 'home' });
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setPurchasedIds([]);
    setMyOrders([]);
    setProgressMap(getSavedProgress('guest'));
    navigate({ page: 'home' });
  };

  const handleOrderUpdated = useCallback((order: UpiOrder) => {
    setMyOrders((prev) => {
      const filtered = prev.filter((o) => o.orderId !== order.orderId);
      return [order, ...filtered];
    });
  }, []);

  const handleOrderVerified = useCallback(
    (productId: string, order: UpiOrder) => {
      handleOrderUpdated(order);
      setPurchasedIds((prev) => {
        if (prev.includes(productId)) return prev;
        const next = [...prev, productId];
        if (currentUser) {
          saveCachedPurchasedItems(currentUser.id, next);
          saveCachedUserProfile({ ...currentUser, purchasedItems: next });
        }
        return next;
      });
    },
    [currentUser, handleOrderUpdated]
  );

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

  const handleDownloadProductDirect = useCallback(
    (product: Product, categoryName: string) => {
      handleAuthorizedDownload({
        id: product.id,
        filename: buildTrialFilename(product),
        fileSize: 'PNG Trial',
        fileType: 'PNG',
        mode: 'download',
        subtitle: categoryName,
        product,
        categoryName,
      });
    },
    [handleAuthorizedDownload]
  );

  const pendingProductIds = useMemo(
    () =>
      Array.from(
        new Set(
          myOrders
            .filter((o) => o.status === 'PENDING_VERIFICATION')
            .map((o) => o.productId)
        )
      ),
    [myOrders]
  );

  const displayName = currentUser?.webShownName ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip bg-white text-[#09090B] dark:bg-[#09090B] dark:text-white flex p-2 sm:p-4 gap-4 transition-colors duration-200">
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('main-content')?.focus();
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#A3E635] focus:text-[#09090B] focus:text-xs focus:font-bold focus:shadow-lg ql-focus"
        >
          Skip to main content
        </a>
        {/* App Shell (blocked & softly uninteractive until Legal & Cookie Gate is accepted) */}
        <div
          aria-hidden={consentGateOpen || undefined}
          inert={consentGateOpen || undefined}
          className={`flex flex-1 min-w-0 gap-4 transition-[filter] duration-300 ${
            consentGateOpen ? 'pointer-events-none select-none' : ''
          }`}
        >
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
          activeUser={displayName}
          onLogout={handleLogout}
        />

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Clean Top Bar with Center Lift Glass Search Bar */}
          <header className="sticky top-4 z-30 h-14 px-3 sm:px-5 rounded-2xl bg-[#FAFAFA]/95 dark:bg-[#111114]/95 border border-[#E4E4E7] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex items-center justify-between gap-2 sm:gap-4 transition-colors duration-200">
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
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
                  <QubitLogo size="sm" showWordmark={false} />
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] max-w-[200px] truncate">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="font-semibold text-[#09090B] dark:text-white cursor-pointer whitespace-nowrap shrink-0 ql-focus rounded-sm"
                >
                  QubitLab
                </button>
                <span aria-hidden="true" className="text-[#A1A1AA] dark:text-white/25 shrink-0">
                  /
                </span>
                <span className="truncate text-[#52525B] dark:text-[#D4D4D8]">
                  {getRouteTitle(route)}
                </span>
              </div>
            </div>

            {/* Center Navbar "Lift" Glass Search Bar + Spotlight Dim */}
            <NavbarSpotlightSearch
              onNavigate={navigate}
              onAskAi={handleAskAiFromSearch}
            />

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <ThemeSlideToggle theme={theme} onToggle={handleToggleTheme} />

              {!currentUser ? (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="hidden sm:inline-flex items-center h-9 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold whitespace-nowrap cursor-pointer ql-btn-primary ql-focus"
                >
                  Login
                </button>
              ) : (
                <UserProfilePill
                  user={currentUser}
                  purchasedCount={purchasedIds.length}
                  theme={theme}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                />
              )}
            </div>
          </header>

          {/* Route Transition Bouncing Dots Bar */}
          <AnimatePresence>
            {isRouteLoading && (
              <motion.div
                key="route-loader-pill"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-2 rounded-full bg-white/90 dark:bg-[#111114]/90 backdrop-blur-lg border border-[#E4E4E7] dark:border-[#A3E635]/30 shadow-lg flex items-center gap-2"
              >
                <QubitBouncingLoader size="sm" tone="lime" label="Loading page" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Route Views */}
          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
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
                    theme={theme}
                    onNavigate={navigate}
                    onExploreCategories={handleExploreCategories}
                  />
                )}

                {route.page === 'category' && (
                  <CategoryPage
                    categoryId={route.categoryId}
                    progressMap={progressMap}
                    purchasedIds={purchasedIds}
                    pendingProductIds={pendingProductIds}
                    onToggleProgress={handleToggleProgress}
                    onBuyProduct={handleBuyProduct}
                    onBackHome={() => navigate({ page: 'home' })}
                    onTriggerDownload={handleAuthorizedDownload}
                  />
                )}

                {route.page === 'pricing' && (
                  <PricingSection
                    onSelectPlan={() =>
                      currentUser
                        ? handleExploreCategories()
                        : navigate({ page: 'login' })
                    }
                  />
                )}

                {route.page === 'code-lab' && <CodeRunnerApp theme={theme} />}

                {route.page === 'ai-solver' && (
                  <AiDoubtSolver initialQuery={aiPrefill} />
                )}

                {route.page === 'support' && (
                  <SupportPage
                    activeUser={currentUser?.username ?? null}
                    onNavigate={navigate}
                  />
                )}

                {route.page === 'login' && (
                  <LoginGate
                    onAuthenticated={handleAuthenticated}
                    onNavigate={navigate}
                  />
                )}

                {route.page === 'admin-payments' && <AdminPaymentsPage />}

                {route.page === 'privacy' && (
                  <PrivacyPage onNavigate={navigate} />
                )}

                {route.page === 'terms' && (
                  <TermsPage onNavigate={navigate} />
                )}

                {route.page === 'refund-policy' && (
                  <RefundPolicyPage onNavigate={navigate} />
                )}

                {route.page === 'cookie-policy' && (
                  <CookiePolicyPage onNavigate={navigate} />
                )}

                {route.page === 'delete-data' && (
                  <DeleteDataPage
                    currentUser={currentUser}
                    onNavigate={navigate}
                    onAccountDeleted={() => {
                      setCurrentUser(null);
                      setPurchasedIds([]);
                      setMyOrders([]);
                      setProgressMap({});
                    }}
                  />
                )}

                {route.page === 'thank-you' && (
                  <ThankYouPage
                    data={thankYouData}
                    activeUser={currentUser?.username ?? null}
                    onNavigate={navigate}
                    onTriggerDownload={handleAuthorizedDownload}
                  />
                )}

                {route.page === 'not-found' && (
                  <NotFoundPage
                    onNavigate={navigate}
                    onExploreCategories={handleExploreCategories}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Grounded Footer with Legal, Business Details & Admin Payments Link */}
          <footer className="mt-auto px-5 py-5 rounded-2xl border border-[#E4E4E7] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#111114] text-xs text-[#52525B] dark:text-[#A1A1AA] space-y-3">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-semibold text-[#09090B] dark:text-white">
                  © 2027 QubitLab · Digital Learning &amp; Developer Resources
                </p>
                <p>
                  Email:{' '}
                  <a
                    href="mailto:support@qubitlab.in"
                    className="underline font-medium text-[#09090B] dark:text-white hover:text-[#3F6212] dark:hover:text-[#A3E635] transition-colors ql-focus rounded-sm"
                  >
                    support@qubitlab.in
                  </a>{' '}
                  · Location: India · Hours: Mon–Sat, 10:00 AM – 8:00 PM IST
                </p>
              </div>

              <nav aria-label="Legal and support links" className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'support' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Support
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'privacy' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'terms' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Terms
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'refund-policy' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Refund Policy
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'cookie-policy' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Cookie Policy
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'delete-data' })}
                  className="hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Delete Data
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'admin-payments' })}
                  className="hover:text-[#09090B] dark:hover:text-[#A3E635] cursor-pointer transition-colors ql-focus rounded-sm"
                >
                  Payments Admin
                </button>
              </nav>
            </div>
            <div className="pt-2.5 border-t border-[#E4E4E7] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
              <span>0% Gateway Fee Direct UPI · No Hidden Charges</span>
              <span>Launch Date: 1 January 2027</span>
            </div>
          </footer>
        </div>
        </div>

        {/* File Download Modal */}
        <DownloadModal
          task={downloadTask}
          onClose={handleCloseDownload}
        />

        {/* Direct UPI Payment Gateway Modal (Anti-Double-Payment & 60fps Animated) */}
        <UpiCheckoutModal
          product={checkoutState?.product ?? null}
          categoryName={checkoutState?.categoryName ?? ''}
          user={currentUser}
          purchasedIds={purchasedIds}
          existingOrders={myOrders}
          onRequireSignIn={() => navigate({ page: 'login' })}
          onClose={handleCloseCheckout}
          onOrderUpdated={handleOrderUpdated}
          onOrderVerified={handleOrderVerified}
          onDownloadProduct={handleDownloadProductDirect}
          onViewThankYou={(summary) => {
            setCheckoutState(null);
            setThankYouData(summary);
            navigate({ page: 'thank-you' });
          }}
        />

        {/* Bubbly Floating Legal & Cookie Consent Gate (First-Time Visitors) */}
        <ConsentGateModal
          open={consentGateOpen}
          onAccept={handleAcceptLegalGate}
        />

        {/* Minimal Storage & Cookie Preferences Banner (suppressed when gate is active) */}
        <CookieBanner onNavigate={navigate} suppressed={true} />
      </div>
    </MotionConfig>
  );
}
