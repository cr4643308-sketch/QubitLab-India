import { CATEGORIES, CATEGORY_MAP, PRODUCTS } from '../data/products';
import type { AppRoute } from '../types/store';

export type SearchFilterId = 'all' | 'vaults' | 'tools' | 'under-999' | 'free';
export type SearchItemKind = 'vault' | 'product' | 'tool' | 'ai';

export interface SearchIndexItem {
  id: string;
  title: string;
  subtitle: string;
  kind: SearchItemKind;
  badge: string;
  keywords: string[];
  price: number; // 0 for free tools & AI topics
  isFree: boolean;
  route: AppRoute;
  aiPrompt?: string;
}

export interface SearchResultEntry {
  item: SearchIndexItem;
  score: number;
  matchedTerm: string;
  correctedFrom?: string;
}

export interface SearchResponse {
  entries: SearchResultEntry[];
  didYouMean: string | null;
}

const RECENT_SEARCHES_KEY = 'qubitlab_recent_searches_v1';
const MAX_RECENT_SEARCHES = 6;

export const SEARCH_FILTER_OPTIONS: { id: SearchFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'vaults', label: 'Tech Vaults' },
  { id: 'tools', label: 'Tools & Labs' },
  { id: 'under-999', label: 'Under ₹999' },
  { id: 'free', label: 'Free' },
];

export const POPULAR_VAULTS: { label: string; route: AppRoute; aiPrompt?: string }[] = [
  { label: 'DSA Vault', route: { page: 'category', categoryId: 'dsa-coding-interview-vault' } },
  { label: 'Cybersecurity', route: { page: 'category', categoryId: 'cybersecurity-ethical-hacking' } },
  { label: 'Python Scripts', route: { page: 'category', categoryId: 'python-automation-scripts' } },
  { label: 'Code Lab', route: { page: 'code-lab' } },
];

const AI_TOPICS: { id: string; title: string; subtitle: string; prompt: string; keywords: string[] }[] = [
  {
    id: 'ai-python',
    title: 'Python',
    subtitle: 'Ask QubitAI about Python loops, decorators, pandas & scripts',
    prompt: 'Explain Python functions, list comprehensions, and decorators with simple examples.',
    keywords: ['python', 'pandas', 'automation', 'django', 'flask', 'pip', 'scripting'],
  },
  {
    id: 'ai-react',
    title: 'React & Frontend',
    subtitle: 'Ask QubitAI about hooks, state, Tailwind CSS & Next.js',
    prompt: 'Explain React useState, useEffect, and component re-rendering with simple examples.',
    keywords: ['react', 'javascript', 'typescript', 'hooks', 'tailwind', 'frontend', 'nextjs', 'html', 'css'],
  },
  {
    id: 'ai-cybersecurity',
    title: 'Cybersecurity',
    subtitle: 'Ask QubitAI about OWASP Top 10, Nmap, Kali & OSI model',
    prompt: 'Explain the OSI vs TCP/IP model and essential Nmap & OWASP security basics.',
    keywords: ['cybersecurity', 'hacking', 'ethical', 'kali', 'owasp', 'nmap', 'wireshark', 'security', 'recon'],
  },
  {
    id: 'ai-math',
    title: 'Mathematics',
    subtitle: '0ms offline solver for algebra, quadratics, calculus & trigonometry',
    prompt: 'x^2 - 5x + 6 = 0',
    keywords: ['math', 'maths', 'mathematics', 'algebra', 'calculus', 'quadratic', 'trigonometry', 'equation', 'matrix'],
  },
  {
    id: 'ai-physics',
    title: 'Physics & Chemistry',
    subtitle: 'Ask QubitAI about Newton’s laws, Ohm’s law, thermodynamics & reactions',
    prompt: "Explain Newton's Laws of Motion and Ohm's Law with formulas and real-world analogies.",
    keywords: ['physics', 'chemistry', 'newton', 'ohm', 'circuits', 'thermodynamics', 'science', 'jee', 'ncert'],
  },
  {
    id: 'ai-biology',
    title: 'Biology & Life Sciences',
    subtitle: 'Ask QubitAI about cell organelles, DNA, genetics & human body systems',
    prompt: 'Explain cell organelles (mitochondria, nucleus) and the main human body systems.',
    keywords: ['biology', 'dna', 'cell', 'genetics', 'anatomy', 'neet', 'human body'],
  },
  {
    id: 'ai-sql',
    title: 'SQL & Databases',
    subtitle: 'Ask QubitAI about JOINs, indexing, normalization & window functions',
    prompt: 'Explain INNER vs LEFT JOIN, database normalization, and SQL window functions.',
    keywords: ['sql', 'database', 'postgres', 'mysql', 'joins', 'dbms', 'indexing', 'mongodb'],
  },
  {
    id: 'ai-dsa',
    title: 'DSA & Algorithms',
    subtitle: 'Ask QubitAI about Two Sum, DP, graphs, trees & Big-O complexity',
    prompt: 'Explain Two Sum, Sliding Window, and Dynamic Programming fundamentals with complexity.',
    keywords: ['dsa', 'algorithm', 'leetcode', 'interview', 'graph', 'tree', 'dp', 'dynamic programming', 'c++', 'java'],
  },
];

let cachedIndex: SearchIndexItem[] | null = null;

export function getSearchIndex(): SearchIndexItem[] {
  if (cachedIndex) return cachedIndex;

  const vaultItems: SearchIndexItem[] = CATEGORIES.map((c) => ({
    id: `vault-${c.id}`,
    title: c.name,
    subtitle: c.tagline,
    kind: 'vault',
    badge: `Vault #${String(c.index).padStart(2, '0')}`,
    keywords: [c.shortName, c.name, c.tagline, c.id.replace(/-/g, ' ')],
    price: 499,
    isFree: false,
    route: { page: 'category', categoryId: c.id },
  }));

  const toolItems: SearchIndexItem[] = [
    {
      id: 'tool-code-lab',
      title: 'Code Lab Sandbox',
      subtitle: 'Run HTML, CSS, JavaScript & Python right in your browser.',
      kind: 'tool',
      badge: 'Free Tool',
      keywords: ['code lab', 'compiler', 'sandbox', 'ide', 'editor', 'python', 'javascript', 'html', 'css', 'run code'],
      price: 0,
      isFree: true,
      route: { page: 'code-lab' },
    },
    {
      id: 'tool-ai-solver',
      title: 'QubitAI Doubt Solver',
      subtitle: 'All-subject Hinglish & English tutor + 0ms offline math solver.',
      kind: 'tool',
      badge: 'Free Tool',
      keywords: ['qubitai', 'ai', 'doubt solver', 'tutor', 'math solver', 'hinglish', 'assistant', 'chat'],
      price: 0,
      isFree: true,
      route: { page: 'ai-solver' },
    },
    {
      id: 'tool-pricing',
      title: 'Pricing & Launch Packs',
      subtitle: 'One-time INR vaults ₹499–₹2,999 · First 5 buyers on 1 Jan 2027 FREE.',
      kind: 'tool',
      badge: '0% Fee',
      keywords: ['pricing', 'plans', 'bundle', 'discount', 'qubit15', 'referral', 'upi', 'free', '499', '1499', '2999'],
      price: 499,
      isFree: false,
      route: { page: 'pricing' },
    },
    {
      id: 'tool-support',
      title: 'Support & Referral Help',
      subtitle: 'Human support (Mon–Sat, 10 AM–8 PM IST), UPI billing & QUBIT15.',
      kind: 'tool',
      badge: 'Support',
      keywords: ['support', 'help', 'contact', 'refund', 'referral', 'qubit15', 'billing', 'email'],
      price: 0,
      isFree: true,
      route: { page: 'support' },
    },
  ];

  const aiItems: SearchIndexItem[] = AI_TOPICS.map((t) => ({
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    kind: 'ai',
    badge: 'Ask QubitAI',
    keywords: t.keywords,
    price: 0,
    isFree: true,
    route: { page: 'ai-solver' },
    aiPrompt: t.prompt,
  }));

  const productItems: SearchIndexItem[] = PRODUCTS.map((p) => {
    const cat = CATEGORY_MAP[p.categoryId];
    return {
      id: `prod-${p.id}`,
      title: p.title,
      subtitle: `${cat?.shortName ?? 'Vault'} · ${p.format} · ₹${p.price.toLocaleString('en-IN')}`,
      kind: 'product',
      badge: `₹${p.price.toLocaleString('en-IN')}`,
      keywords: [p.title, p.description, p.format, p.meta, cat?.name ?? '', cat?.shortName ?? '', ...p.highlights],
      price: p.price,
      isFree: p.price === 0,
      route: { page: 'category', categoryId: p.categoryId },
    };
  });

  cachedIndex = [...vaultItems, ...toolItems, ...aiItems, ...productItems];
  return cachedIndex;
}

// Fast bounded Levenshtein distance for lightweight typo tolerance
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 4;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const ca = a[i - 1];
    for (let j = 1; j <= n; j += 1) {
      const cost = ca === b[j - 1] ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      // Treat single adjacent character transpositions (e.g. "pyhton", "recat") as 1 edit
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, prev[j - 1]); // quick boost approximation
      }
      curr[j] = val;
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j += 1) {
    if (haystack[j] === needle[i]) i += 1;
  }
  return i === needle.length;
}

function matchesFilter(item: SearchIndexItem, filter: SearchFilterId): boolean {
  switch (filter) {
    case 'vaults':
      return item.kind === 'vault' || item.kind === 'product';
    case 'tools':
      return item.kind === 'tool' || item.kind === 'ai';
    case 'under-999':
      return !item.isFree && item.price < 1000;
    case 'free':
      return item.isFree;
    case 'all':
    default:
      return true;
  }
}

export function searchQubitLab(
  rawQuery: string,
  filter: SearchFilterId = 'all',
  limit = 12
): SearchResponse {
  const query = rawQuery.trim().toLowerCase();
  const items = getSearchIndex().filter((item) => matchesFilter(item, filter));

  if (!query) {
    const defaults = items
      .filter((item) => item.kind === 'vault' || item.kind === 'tool' || item.kind === 'ai')
      .slice(0, 8)
      .map((item) => ({ item, score: 1, matchedTerm: '' }));
    return { entries: defaults, didYouMean: null };
  }

  const queryTokens = query.split(/\s+/).filter(Boolean);
  const scored: SearchResultEntry[] = [];
  let topCorrection: { term: string; score: number } | null = null;

  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const subLower = item.subtitle.toLowerCase();
    const allWords = `${titleLower} ${item.keywords.join(' ').toLowerCase()}`
      .split(/[^a-z0-9+]+/)
      .filter((w) => w.length >= 2);

    let score = 0;
    let matchedTerm = query;
    let correctedFrom: string | undefined;

    if (titleLower === query) {
      score += 120;
    } else if (titleLower.startsWith(query)) {
      score += 95;
    } else if (titleLower.includes(query)) {
      score += 75;
    } else if (subLower.includes(query)) {
      score += 42;
    } else if (item.keywords.some((kw) => kw.toLowerCase().includes(query))) {
      score += 50;
    }

    // Per-token exact & fuzzy match
    let tokenHits = 0;
    for (const qt of queryTokens) {
      if (titleLower.includes(qt)) {
        tokenHits += 1;
        score += 24;
        continue;
      }
      if (subLower.includes(qt) || item.keywords.some((kw) => kw.toLowerCase().includes(qt))) {
        tokenHits += 1;
        score += 14;
        continue;
      }

      // Fuzzy Levenshtein + subsequence match for typos like "pyhton", "cybrsec", "recat", "matsh"
      if (qt.length >= 3) {
        const maxDist = qt.length >= 6 ? 2 : qt.length >= 4 ? 2 : 1;
        let bestDist = 99;
        let bestWord = '';
        for (const w of allWords) {
          if (
            qt.length >= 4 &&
            w.startsWith(qt.slice(0, 2)) &&
            isSubsequence(qt, w) &&
            (w.length - qt.length <= 7 || qt.length / w.length >= 0.48)
          ) {
            bestDist = Math.min(bestDist, 1);
            bestWord = w;
            break;
          }
          const d = levenshtein(qt, w);
          if (d < bestDist) {
            bestDist = d;
            bestWord = w;
          }
        }
        if (bestDist <= maxDist && bestWord) {
          tokenHits += 1;
          score += bestDist === 1 ? 26 : 16;
          matchedTerm = bestWord;
          correctedFrom = bestWord;
          if (!topCorrection || score > topCorrection.score) {
            topCorrection = { term: bestWord, score };
          }
        }
      }
    }

    if (score > 0 && (tokenHits > 0 || score >= 40)) {
      // Gently prioritize vaults, free tools & AI topics over long-tail product items when scores tie
      if (item.kind === 'vault') score += 10;
      if (item.kind === 'tool') score += 9;
      if (item.kind === 'ai') score += 7;
      scored.push({ item, score, matchedTerm, correctedFrom });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.price - b.item.price);
  const sliced = scored.slice(0, limit);

  const hasExactMatch = sliced.some((e) => e.item.title.toLowerCase().includes(query));
  const didYouMean =
    !hasExactMatch && topCorrection && topCorrection.term !== query
      ? formatCorrectionWord(topCorrection.term)
      : null;

  return { entries: sliced, didYouMean };
}

function formatCorrectionWord(word: string): string {
  const known: Record<string, string> = {
    python: 'Python',
    react: 'React',
    cybersecurity: 'Cybersecurity',
    javascript: 'JavaScript',
    typescript: 'TypeScript',
    mathematics: 'Mathematics',
    maths: 'Mathematics',
    sql: 'SQL',
    dsa: 'DSA',
    linux: 'Linux',
    termux: 'Termux',
    cloud: 'Cloud',
    aws: 'AWS',
  };
  return known[word.toLowerCase()] ?? word.charAt(0).toUpperCase() + word.slice(1);
}

// LocalStorage Recent Searches
export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const clean = query.trim().slice(0, 60);
  if (!clean) return loadRecentSearches();
  try {
    const current = loadRecentSearches().filter(
      (x) => x.toLowerCase() !== clean.toLowerCase()
    );
    const next = [clean, ...current].slice(0, MAX_RECENT_SEARCHES);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [clean];
  }
}

export function removeRecentSearch(query: string): string[] {
  try {
    const next = loadRecentSearches().filter(
      (x) => x.toLowerCase() !== query.trim().toLowerCase()
    );
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore storage errors
  }
}
