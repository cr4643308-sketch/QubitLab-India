import { useEffect } from 'react';
import { CATEGORY_MAP } from '../data/products';
import type { AppRoute } from '../types/store';

interface MetaContent {
  title: string;
  description: string;
}

const DEFAULT_DESCRIPTION =
  'Master DSA, Cybersecurity, Python, and college vivas with practical vaults, a live browser Code Lab, and All-Subject QubitAI. Launching 1 Jan 2027.';

function getMetaForRoute(route: AppRoute): MetaContent {
  switch (route.page) {
    case 'home':
      return {
        title: 'QubitLab — Coding Vaults, AI Tutor & Code Lab',
        description: DEFAULT_DESCRIPTION,
      };
    case 'pricing':
      return {
        title: 'Pricing & Launch Packs | QubitLab',
        description:
          'One-time developer vaults priced ₹499–₹2,999 via PhonePe, Paytm, GPay & UPI. First 5 launch customers on 1 Jan 2027 get free access.',
      };
    case 'code-lab':
      return {
        title: 'Code Lab — Live HTML, CSS, JS & Python | QubitLab',
        description:
          'Write, run, and test HTML, CSS, JavaScript, and Python directly inside an isolated browser sandbox with zero installation.',
      };
    case 'ai-solver':
      return {
        title: 'QubitAI — All-Subject Smart Tutor & Math Solver | QubitLab',
        description:
          'Solve Maths instantly offline with a 0ms math engine, plus get clear step-by-step explanations in Science, Coding, and Cybersecurity.',
      };
    case 'support':
      return {
        title: 'Support, Contact & Referrals | QubitLab',
        description:
          'Reach support@qubitlab.in, claim 10%–15% peer referral codes, or get help with UPI checkout and college viva files.',
      };
    case 'login':
      return {
        title: 'Sign In or Create Access Key | QubitLab',
        description:
          'Sign in securely to QubitLab to unlock your purchased coding vaults, track study progress, and access trial downloads.',
      };
    case 'privacy':
      return {
        title: 'Privacy Policy | QubitLab',
        description:
          'Learn how QubitLab handles local storage preferences, trial UPI checkout verification, QubitAI queries, and your privacy rights.',
      };
    case 'terms':
      return {
        title: 'Terms of Service | QubitLab',
        description:
          'Review QubitLab licensing terms for digital coding vaults, refund policy, acceptable Code Lab use, and launch conditions.',
      };
    case 'refund-policy':
      return {
        title: 'Refund & Cancellation Policy | QubitLab',
        description:
          'Clear digital product refund terms, duplicate UPI payment resolution timelines, and billing support details for QubitLab.',
      };
    case 'cookie-policy':
      return {
        title: 'Cookie & Storage Policy | QubitLab',
        description:
          'Details of essential cookies and localStorage keys used by QubitLab, plus controls for optional analytics preferences.',
      };
    case 'delete-data':
      return {
        title: 'Delete Account & Data | QubitLab',
        description:
          'Clear your local QubitLab browser data or request permanent deletion of your account and server records.',
      };
    case 'thank-you':
      return {
        title: 'Thank You | QubitLab',
        description:
          'Your QubitLab order or account is confirmed. Access your trial pack download and share your referral discount code.',
      };
    case 'not-found':
      return {
        title: 'Page Not Found (404) | QubitLab',
        description:
          'The QubitLab page you are looking for does not exist. Return to the main dashboard to explore 15 coding vaults and tools.',
      };
    case 'admin-payments':
      return {
        title: 'Admin Payments Gateway | QubitLab',
        description:
          'Protected QubitLab UPI payment verification queue, rotation manager, and webhook controls.',
      };
    case 'category': {
      const cat = CATEGORY_MAP[route.categoryId];
      if (!cat) {
        return {
          title: 'Category Not Found | QubitLab',
          description: 'Explore 15 practical coding and interview preparation vaults inside QubitLab.',
        };
      }
      return {
        title: `${cat.name} | QubitLab`,
        description: `${cat.tagline} Instant one-time packs built for Indian students on QubitLab.`,
      };
    }
  }
}

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Syncs document.title, meta description, Open Graph, Twitter cards,
 * and canonical URL whenever the active QubitLab route changes.
 */
export function usePageMeta(route: AppRoute): void {
  useEffect(() => {
    const { title, description } = getMetaForRoute(route);
    document.title = title;

    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    const configuredOrigin =
      (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';
    const baseOrigin = configuredOrigin || window.location.origin;
    const hashPath =
      route.page === 'home'
        ? ''
        : route.page === 'category'
        ? `/#/category/${route.categoryId}`
        : route.page === 'delete-data'
        ? '/#/account/delete-data'
        : route.page === 'not-found'
        ? '/#/404'
        : `/#/${route.page}`;
    const canonicalUrl = `${baseOrigin}${hashPath || '/'}`;

    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [route]);
}
