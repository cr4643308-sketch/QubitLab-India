import { canTrackAnalytics } from './consent';

type AnalyticsProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    plausible?: (eventName: string, options?: { props?: AnalyticsProps }) => void;
  }
}

const PLAUSIBLE_DOMAIN =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined)?.trim() || ''
    : '';

/**
 * Lightweight, consent-gated analytics hook.
 * No external scripts are injected unless VITE_PLAUSIBLE_DOMAIN is explicitly configured
 * and the visitor opts in via the storage banner. Zero blocking on initial page load.
 */
export function trackEvent(eventName: string, props?: AnalyticsProps): void {
  if (!PLAUSIBLE_DOMAIN || !canTrackAnalytics()) return;
  try {
    if (typeof window !== 'undefined' && typeof window.plausible === 'function') {
      window.plausible(eventName, props ? { props } : undefined);
    }
  } catch {
    // Analytics must never interrupt user flows
  }
}

export function trackPageView(routePath: string): void {
  trackEvent('pageview', { path: routePath });
}
