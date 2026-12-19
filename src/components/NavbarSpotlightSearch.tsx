import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  FolderKanban,
  Mic,
  MicOff,
  Package,
  Search,
  Sparkles,
  TerminalSquare,
  X,
} from 'lucide-react';
import { QubitBouncingLoader } from './QubitBouncingLoader';
import {
  clearRecentSearches,
  loadRecentSearches,
  POPULAR_VAULTS,
  removeRecentSearch,
  saveRecentSearch,
  SEARCH_FILTER_OPTIONS,
  searchQubitLab,
  type SearchFilterId,
  type SearchItemKind,
  type SearchResultEntry,
} from '../utils/smartSearch';
import type { AppRoute } from '../types/store';

interface NavbarSpotlightSearchProps {
  onNavigate: (route: AppRoute) => void;
  onAskAi: (query: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function highlightMatch(text: string, query: string, fallbackTerm?: string): React.ReactNode {
  const cleanQuery = query.trim();
  const terms = [cleanQuery, fallbackTerm || ''].filter((t) => t.length >= 2);
  if (terms.length === 0) return text;

  const lower = text.toLowerCase();
  for (const term of terms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1) {
      const before = text.slice(0, idx);
      const match = text.slice(idx, idx + term.length);
      const after = text.slice(idx + term.length);
      return (
        <>
          {before}
          <mark className="bg-[#A3E635]/40 dark:bg-[#A3E635]/30 text-[#09090B] dark:text-white rounded px-0.5 font-semibold">
            {match}
          </mark>
          {after}
        </>
      );
    }
  }
  return text;
}

const GROUP_META: Record<SearchItemKind, { label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = {
  vault: { label: 'Tech Vaults', icon: FolderKanban },
  tool: { label: 'Tools & Labs', icon: TerminalSquare },
  ai: { label: 'QubitAI Topics', icon: Sparkles },
  product: { label: 'Packs & Resources', icon: Package },
};

const GROUP_ORDER: SearchItemKind[] = ['vault', 'tool', 'ai', 'product'];

export function NavbarSpotlightSearch({ onNavigate, onAskAi }: NavbarSpotlightSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilterId>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const searchPulseTimerRef = useRef<number | null>(null);

  // Brief 60fps bouncing dot pulse when query changes for responsive search feel
  useEffect(() => {
    if (!open || !query.trim()) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    if (searchPulseTimerRef.current) window.clearTimeout(searchPulseTimerRef.current);
    searchPulseTimerRef.current = window.setTimeout(() => {
      setIsSearching(false);
    }, 180);
    return () => {
      if (searchPulseTimerRef.current) window.clearTimeout(searchPulseTimerRef.current);
    };
  }, [query, open, filter]);

  const results = useMemo(() => searchQubitLab(query, filter, 12), [query, filter]);

  const groupedEntries = useMemo(() => {
    const groups: { kind: SearchItemKind; items: { entry: SearchResultEntry; flatIdx: number }[] }[] = [];
    let flatIdx = 0;
    for (const kind of GROUP_ORDER) {
      const matched = results.entries.filter((e) => e.item.kind === kind);
      if (matched.length > 0) {
        groups.push({
          kind,
          items: matched.map((entry) => ({ entry, flatIdx: flatIdx++ })),
        });
      }
    }
    return groups;
  }, [results.entries]);

  const flatEntries = useMemo(() => {
    const list: SearchResultEntry[] = [];
    for (const g of groupedEntries) {
      for (const row of g.items) list.push(row.entry);
    }
    return list;
  }, [groupedEntries]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filter, open]);

  const openSpotlight = useCallback((startVoice = false) => {
    setRecentSearches(loadRecentSearches());
    setVoiceNote(null);
    setOpen(true);
    window.setTimeout(() => {
      inputRef.current?.focus();
      if (startVoice) {
        // Triggered below via separate handler
      }
    }, 40);
  }, []);

  const closeSpotlight = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setVoiceNote(null);
    setOpen(false);
  }, []);

  // Global Cmd/Ctrl + K & Escape handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) {
          closeSpotlight();
        } else {
          openSpotlight();
        }
        return;
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        closeSpotlight();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, openSpotlight, closeSpotlight]);

  // Prevent background page scroll while spotlight overlay is active
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (searchPulseTimerRef.current) window.clearTimeout(searchPulseTimerRef.current);
    };
  }, []);

  const handleSelectEntry = (entry: SearchResultEntry) => {
    const termToSave = query.trim() || entry.item.title;
    setRecentSearches(saveRecentSearch(termToSave));
    closeSpotlight();
    if (entry.item.kind === 'ai' && entry.item.aiPrompt) {
      onAskAi(entry.item.aiPrompt);
      return;
    }
    onNavigate(entry.item.route);
  };

  const handleAskAiWithQuery = () => {
    const q = query.trim();
    if (!q) return;
    setRecentSearches(saveRecentSearch(q));
    closeSpotlight();
    onAskAi(q);
  };

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote('Voice search is not supported in this browser — please type instead.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        if (transcript) {
          setQuery(transcript);
          setVoiceNote(null);
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNote('Could not capture audio. Please check mic permission or type.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setVoiceNote(null);
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNote('Voice search unavailable right now.');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatEntries.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatEntries.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatEntries.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatEntries[activeIndex]) {
        handleSelectEntry(flatEntries[activeIndex]);
      } else if (query.trim()) {
        handleAskAiWithQuery();
      }
    }
  };

  const showZeroResults = query.trim().length > 0 && flatEntries.length === 0;

  return (
    <>
      {/* Resting Center Navbar "Lift" Glass Pill Trigger */}
      <div className="flex-1 flex justify-center min-w-0 px-1 sm:px-2">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => openSpotlight()}
          aria-label="Open smart search"
          aria-haspopup="dialog"
          aria-expanded={open}
          className="group ql-search-glass h-10 w-full max-w-[420px] min-w-[40px] rounded-full pl-1.5 pr-2.5 sm:pr-3 flex items-center justify-between gap-2 text-left cursor-pointer ql-focus"
        >
          <div className="flex items-center gap-2 min-w-0">
            {/* Glossy Left Icon Bubble */}
            <span
              aria-hidden="true"
              className="ql-search-bubble h-7 w-7 rounded-full flex items-center justify-center shrink-0 text-[#09090B] dark:text-[#A3E635] group-hover:bg-[#A3E635]/20 group-hover:border-[#A3E635]"
            >
              <Search strokeWidth={2.2} className="h-3.5 w-3.5" />
            </span>

            <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] truncate hidden sm:inline">
              {query.trim() ? query : 'Search vaults, Python, DSA, AI...'}
            </span>
            <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] truncate sm:hidden">
              Search
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-white/[0.08] border border-[#E4E4E7] dark:border-white/[0.1] font-mono text-[10px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
              ⌘K
            </span>
            <span
              aria-hidden="true"
              className="h-6 w-6 rounded-full flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#09090B] dark:group-hover:text-[#A3E635] transition-colors"
            >
              <Mic strokeWidth={1.9} className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>
      </div>

      {/* Spotlight Dim + Illuminated Search Bar & Suggestion Panel Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="fixed inset-0 z-[80] flex flex-col items-center pt-4 sm:pt-5 px-3 sm:px-6"
                role="dialog"
                aria-modal="true"
                aria-label="QubitLab Smart Search"
              >
                {/* Dimmed & Gently Blurred Full-Page Spotlight Backdrop */}
                <motion.div
                  key="spotlight-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  onClick={closeSpotlight}
                  aria-hidden="true"
                  className="fixed inset-0 bg-black/45 backdrop-blur-[3px]"
                />

                {/* Sharply Illuminated Lifted Search Container */}
                <motion.div
                  key="spotlight-container"
                  initial={{ opacity: 0, y: -6, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="relative z-10 w-full max-w-[640px] flex flex-col gap-3"
                >
                  {/* Active Lifted Glass Search Pill */}
                  <div className="ql-search-glass ql-search-glass-active h-13 w-full rounded-full pl-2 pr-2.5 flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="ql-search-bubble ql-search-bubble-active h-9 w-9 rounded-full flex items-center justify-center shrink-0"
                    >
                      <Search strokeWidth={2.4} className="h-4 w-4" />
                    </span>

                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (voiceNote) setVoiceNote(null);
                      }}
                      onKeyDown={handleInputKeyDown}
                      placeholder='Search 15 vaults, "python", "cybersec", or ask AI...'
                      aria-label="Search QubitLab"
                      autoComplete="off"
                      className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] font-medium text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none"
                    />

                    {isSearching && (
                      <QubitBouncingLoader
                        size="sm"
                        tone="lime"
                        label="Searching"
                        className="shrink-0 mr-1"
                      />
                    )}

                    {/* Morphing Right Action Icon: Mic <-> Clear X */}
                    <AnimatePresence mode="wait" initial={false}>
                      {query.length > 0 ? (
                        <motion.button
                          key="clear-btn"
                          type="button"
                          initial={{ scale: 0.7, opacity: 0, rotate: -45 }}
                          animate={{ scale: 1, opacity: 1, rotate: 0 }}
                          exit={{ scale: 0.7, opacity: 0, rotate: 45 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          onClick={() => {
                            setQuery('');
                            inputRef.current?.focus();
                          }}
                          aria-label="Clear search"
                          className="h-8 w-8 rounded-full bg-[#F4F4F5] dark:bg-white/[0.1] hover:bg-[#A3E635] text-[#09090B] dark:text-white hover:text-[#09090B] flex items-center justify-center shrink-0 cursor-pointer transition-colors ql-focus"
                        >
                          <X strokeWidth={2.2} className="h-4 w-4" />
                        </motion.button>
                      ) : (
                        <motion.button
                          key="mic-btn"
                          type="button"
                          initial={{ scale: 0.75, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.75, opacity: 0 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          onClick={handleToggleVoice}
                          aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
                          title={isListening ? 'Listening… click to stop' : 'Voice search'}
                          className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ql-focus ${
                            isListening
                              ? 'bg-[#A3E635] text-[#09090B] shadow-[0_0_16px_rgba(163,230,53,0.65)]'
                              : 'bg-[#F4F4F5] dark:bg-white/[0.08] text-[#52525B] dark:text-[#D4D4D8] hover:text-[#09090B] dark:hover:text-[#A3E635]'
                          }`}
                        >
                          {isListening ? (
                            <MicOff strokeWidth={2.2} className="h-4 w-4" />
                          ) : (
                            <Mic strokeWidth={2} className="h-4 w-4" />
                          )}
                        </motion.button>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      onClick={() => {
                        closeSpotlight();
                        triggerRef.current?.focus();
                      }}
                      className="hidden sm:inline-flex items-center px-2.5 h-7 rounded-full bg-[#F4F4F5] dark:bg-white/[0.08] border border-[#E4E4E7] dark:border-white/[0.1] font-mono text-[10px] font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white cursor-pointer transition-colors"
                    >
                      ESC
                    </button>
                  </div>

                  {/* Floating Rounded-3xl Suggestion Panel */}
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.99 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="rounded-3xl bg-white/95 dark:bg-[#111114]/95 backdrop-blur-xl border border-[#E4E4E7] dark:border-[#A3E635]/25 ql-floating-modal overflow-hidden flex flex-col max-h-[calc(100vh-7.5rem)]"
                  >
                    {/* Filter Chips Bar (Filter After Search) */}
                    <div className="px-4 py-3 border-b border-[#E4E4E7] dark:border-white/[0.08] flex items-center gap-1.5 overflow-x-auto ql-scroll">
                      {SEARCH_FILTER_OPTIONS.map((chip) => {
                        const active = filter === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setFilter(chip.id)}
                            className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ql-focus ${
                              active
                                ? 'text-[#09090B] font-bold'
                                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white bg-[#F4F4F5]/70 dark:bg-white/[0.05]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="spotlight-filter-pill"
                                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                                className="absolute inset-0 rounded-full bg-[#A3E635] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
                              />
                            )}
                            <span className="relative z-10">{chip.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional voice feedback notice */}
                    <AnimatePresence>
                      {(isListening || voiceNote) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="px-4 py-2 border-b border-[#E4E4E7] dark:border-white/[0.08] bg-[#F7FEE7] dark:bg-[#A3E635]/10 flex items-center gap-2 text-xs text-[#3F6212] dark:text-[#A3E635]"
                        >
                          {isListening ? (
                            <>
                              <QubitBouncingLoader size="sm" tone="lime" label="Listening" />
                              <span className="font-semibold">Listening… speak a topic or vault name.</span>
                            </>
                          ) : (
                            <span className="font-medium">{voiceNote}</span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Scrollable Body */}
                    <div className="overflow-y-auto ql-scroll p-3 sm:p-4 space-y-4">
                      {/* Fuzzy Correction Hint */}
                      {results.didYouMean && query.trim() && (
                        <div className="px-3 py-2 rounded-2xl bg-[#F7FEE7] dark:bg-[#A3E635]/10 border border-[#BEF264] dark:border-[#A3E635]/30 flex items-center gap-2 text-xs text-[#3F6212] dark:text-[#A3E635]">
                          <Sparkles strokeWidth={2} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Showing results for{' '}
                            <button
                              type="button"
                              onClick={() => setQuery(results.didYouMean!)}
                              className="font-bold underline cursor-pointer"
                            >
                              {results.didYouMean}
                            </button>
                          </span>
                        </div>
                      )}

                      {/* Recent Searches when empty */}
                      {!query.trim() && recentSearches.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between px-1">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                              <Clock strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Recent Searches</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                clearRecentSearches();
                                setRecentSearches([]);
                              }}
                              className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#A3E635] cursor-pointer transition-colors"
                            >
                              Clear all
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2 px-1">
                            {recentSearches.map((term) => (
                              <span
                                key={term}
                                className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-[#F4F4F5] dark:bg-white/[0.06] border border-[#E4E4E7] dark:border-white/[0.1] text-xs font-medium text-[#09090B] dark:text-[#E4E4E7] hover:border-[#A3E635] transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => setQuery(term)}
                                  className="cursor-pointer truncate max-w-[160px]"
                                >
                                  {term}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove recent search ${term}`}
                                  onClick={() => setRecentSearches(removeRecentSearch(term))}
                                  className="h-4 w-4 rounded-full flex items-center justify-center text-[#71717A] hover:text-[#09090B] dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                >
                                  <X strokeWidth={2.4} className="h-2.5 w-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Zero-Results Recovery State */}
                      {showZeroResults ? (
                        <div className="py-6 px-3 text-center space-y-5">
                          <div className="space-y-1.5">
                            <p className="font-serif text-2xl sm:text-3xl text-[#09090B] dark:text-white">
                              No direct match for &ldquo;{query.trim()}&rdquo;
                            </p>
                            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA]">
                              Try a popular vault below or let QubitAI explain it instantly.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-center gap-2">
                            {POPULAR_VAULTS.map((vault) => (
                              <button
                                key={vault.label}
                                type="button"
                                onClick={() => {
                                  setRecentSearches(saveRecentSearch(vault.label));
                                  closeSpotlight();
                                  onNavigate(vault.route);
                                }}
                                className="px-3.5 py-1.5 rounded-full bg-[#F4F4F5] dark:bg-white/[0.06] border border-[#E4E4E7] dark:border-white/[0.12] hover:border-[#A3E635] text-xs font-semibold text-[#09090B] dark:text-white cursor-pointer transition-colors"
                              >
                                {vault.label}
                              </button>
                            ))}
                          </div>

                          <div>
                            <button
                              type="button"
                              onClick={handleAskAiWithQuery}
                              className="h-11 px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-[0.96] ql-btn-primary ql-focus"
                            >
                              <Sparkles strokeWidth={2.2} className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-[260px]">
                                Ask QubitAI about &ldquo;{query.trim()}&rdquo;
                              </span>
                              <ArrowRight strokeWidth={2.2} className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Categorized Live Results */
                        <div className="space-y-4">
                          {groupedEntries.map((group) => {
                            const meta = GROUP_META[group.kind];
                            const GroupIcon = meta.icon;
                            return (
                              <div key={group.kind} className="space-y-1.5">
                                <div className="px-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                                  <GroupIcon strokeWidth={1.9} className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{query.trim() ? meta.label : `Popular ${meta.label}`}</span>
                                </div>

                                <div className="space-y-1">
                                  {group.items.map(({ entry, flatIdx }) => {
                                    const isActive = flatIdx === activeIndex;
                                    return (
                                      <button
                                        key={entry.item.id}
                                        type="button"
                                        onMouseEnter={() => setActiveIndex(flatIdx)}
                                        onClick={() => handleSelectEntry(entry)}
                                        className={`w-full text-left px-3 py-2.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-colors border ${
                                          isActive
                                            ? 'bg-[#F7FEE7] dark:bg-[#A3E635]/14 border-[#A3E635]/60'
                                            : 'bg-transparent border-transparent hover:bg-[#F4F4F5] dark:hover:bg-white/[0.04]'
                                        }`}
                                      >
                                        <div className="min-w-0 flex-1">
                                          <p className="text-sm font-semibold text-[#09090B] dark:text-white truncate">
                                            {highlightMatch(entry.item.title, query, entry.correctedFrom)}
                                          </p>
                                          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] truncate mt-0.5">
                                            {entry.item.subtitle}
                                          </p>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className="ql-micro-pill text-[#3F6212] dark:text-[#A3E635] border-[#BEF264] dark:border-[#A3E635]/35 bg-[#F7FEE7]/80 dark:bg-[#A3E635]/10">
                                            {entry.item.badge}
                                          </span>
                                          {isActive && (
                                            <CornerDownLeft
                                              strokeWidth={2}
                                              className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]"
                                              aria-hidden="true"
                                            />
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Subtle Footer Keyboard Legend */}
                    <div className="px-4 py-2.5 border-t border-[#E4E4E7] dark:border-white/[0.08] bg-[#FAFAFA]/80 dark:bg-[#09090B]/60 flex items-center justify-between gap-2 text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
                      <div className="flex items-center gap-3">
                        <span>↑↓ Navigate</span>
                        <span>↵ Open</span>
                        <span>Esc Close</span>
                      </div>
                      {query.trim() && !showZeroResults && (
                        <button
                          type="button"
                          onClick={handleAskAiWithQuery}
                          className="font-semibold text-[#3F6212] dark:text-[#A3E635] hover:underline cursor-pointer truncate max-w-[200px]"
                        >
                          Ask QubitAI →
                        </button>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
