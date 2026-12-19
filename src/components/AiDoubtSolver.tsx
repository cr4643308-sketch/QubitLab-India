import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUp,
  Atom,
  AudioLines,
  Calculator,
  Check,
  Code2,
  Copy,
  Dna,
  Layers,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { matchAllSubjectKnowledge } from '../data/allSubjectKnowledgeBase';
import { solveMathQuery } from '../utils/mathSolver';
import { sanitizeTextInput } from '../utils/sanitize';
import { QubitBouncingLoader } from './QubitBouncingLoader';

type ReplyMode = 'hinglish' | 'english';
type ExplanationDepth = 'concise' | 'step-by-step' | 'interview';
type LanguageFocus = 'auto' | 'Python' | 'JavaScript' | 'TypeScript' | 'C++' | 'SQL';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  isError?: boolean;
  retryPrompt?: string;
  source?: 'live' | 'kb' | 'math';
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const QUICK_ACTIONS = [
  {
    label: 'Solve a Maths Problem',
    prompt: 'x^2 - 5x + 6 = 0',
    icon: Calculator,
  },
  {
    label: 'Physics / Chemistry Concept',
    prompt: "Explain Newton's Laws of Motion and Ohm's Law with formulas and real-world analogies.",
    icon: Atom,
  },
  {
    label: 'Biology & Human Body',
    prompt: 'Explain cell organelles (mitochondria, nucleus) and the main human body systems.',
    icon: Dna,
  },
  {
    label: 'Coding & Cybersecurity',
    prompt: 'Explain OSI vs TCP/IP model, Nmap & Wireshark essentials, and Two Sum in Python.',
    icon: Code2,
  },
] as const;

const DEPTH_OPTIONS: { id: ExplanationDepth; label: string; desc: string }[] = [
  { id: 'concise', label: 'Concise', desc: 'Short explanation and minimal code' },
  { id: 'step-by-step', label: 'Step-by-Step', desc: 'Clear walkthrough with key takeaway' },
  { id: 'interview', label: 'Interview Prep', desc: 'Approach, Big-O complexity, edge cases' },
];

const LANGUAGE_OPTIONS: LanguageFocus[] = [
  'auto',
  'Python',
  'JavaScript',
  'TypeScript',
  'C++',
  'SQL',
];

function GlowingAiOrb({ size = 'lg', thinking = false }: { size?: 'lg' | 'sm'; thinking?: boolean }) {
  const dim = size === 'lg' ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-8 w-8';
  return (
    <div className={`relative ${dim} shrink-0 select-none`} aria-hidden="true">
      {/* Subtle lime ambient glow */}
      <motion.div
        animate={
          thinking
            ? { scale: [1, 1.24, 1], opacity: [0.35, 0.7, 0.35] }
            : { scale: [1, 1.1, 1], opacity: [0.22, 0.42, 0.22] }
        }
        transition={{
          duration: thinking ? 1.1 : 3.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-0 rounded-full blur-xl bg-[radial-gradient(circle_at_35%_30%,#A3E635_0%,rgba(163,230,53,0.35)_52%,transparent_100%)]"
      />

      {/* Monochrome obsidian + lime orbital sphere */}
      <motion.div
        animate={
          thinking
            ? { scale: [0.96, 1.06, 0.96], rotate: [0, 360] }
            : { scale: [1, 1.02, 1], rotate: [0, 360] }
        }
        transition={{
          scale: { duration: thinking ? 1 : 3.6, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: thinking ? 3.2 : 16, repeat: Infinity, ease: 'linear' },
        }}
        className="relative h-full w-full rounded-full overflow-hidden border border-[#A3E635]/40 shadow-[inset_-8px_-10px_22px_rgba(9,9,11,0.85),inset_6px_8px_18px_rgba(255,255,255,0.45),0_8px_28px_rgba(163,230,53,0.22)] bg-[conic-gradient(from_120deg,#A3E635,#18181B,#D9F99D,#09090B,#65A30D,#A3E635)]"
      >
        <div className="absolute inset-[16%] rounded-full bg-[radial-gradient(circle_at_30%_26%,rgba(255,255,255,0.75)_0%,rgba(163,230,53,0.28)_42%,rgba(9,9,11,0.18)_78%,transparent_100%)]" />
      </motion.div>
    </div>
  );
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#09090B] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md font-mono text-[0.88em] bg-[#E4E4E7]/80 dark:bg-white/[0.1] text-[#09090B] dark:text-[#A3E635]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SafeMessageBody({
  text,
  messageId,
  copiedKey,
  onCopyCode,
}: {
  text: string;
  messageId: string;
  copiedKey: string | null;
  onCopyCode: (key: string, code: string) => void;
}) {
  const segments: Array<{ kind: 'text'; content: string } | { kind: 'code'; lang: string; content: string }> = [];
  const regex = /```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', content: text.slice(lastIndex, match.index) });
    }
    segments.push({
      kind: 'code',
      lang: match[1] || 'code',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    segments.push({ kind: 'text', content: text.slice(lastIndex) });
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {segments.map((seg, idx) => {
        if (seg.kind === 'code') {
          const key = `${messageId}-${idx}`;
          const isCopied = copiedKey === key;
          return (
            <div
              key={key}
              className="rounded-xl bg-[#09090B] border border-white/[0.1] overflow-hidden"
            >
              <div className="px-3.5 py-2 bg-[#111114] border-b border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
                <span className="uppercase tracking-wide">{seg.lang}</span>
                <button
                  type="button"
                  onClick={() => onCopyCode(key, seg.content)}
                  className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isCopied ? 'text-[#A3E635]' : 'text-[#D4D4D8] hover:text-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check strokeWidth={2.2} className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 font-mono text-xs text-[#F4F4F5] overflow-x-auto ql-scroll">
                <code>{seg.content}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.content.trim().split('\n');
        if (!seg.content.trim()) return null;
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;
              if (trimmed === '---') {
                return <hr key={lIdx} className="border-[#E4E4E7] dark:border-white/[0.1] my-2.5" />;
              }
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lIdx} className="font-display text-sm font-bold text-[#09090B] dark:text-white pt-1">
                    {renderInlineFormatting(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lIdx} className="font-display text-base font-bold text-[#09090B] dark:text-white pt-1">
                    {renderInlineFormatting(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#65A30D] dark:bg-[#A3E635] shrink-0" />
                    <p>{renderInlineFormatting(trimmed.slice(2))}</p>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInlineFormatting(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

interface AiDoubtSolverProps {
  initialQuery?: { text: string; seq: number } | null;
}

export function AiDoubtSolver({ initialQuery = null }: AiDoubtSolverProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<ReplyMode>('hinglish');
  const [depth, setDepth] = useState<ExplanationDepth>('step-by-step');
  const [languageFocus, setLanguageFocus] = useState<LanguageFocus>('auto');
  const [isLoading, setIsLoading] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const lastPrefillSeqRef = useRef<number>(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!initialQuery || !initialQuery.text.trim() || initialQuery.seq === lastPrefillSeqRef.current) {
      return;
    }
    lastPrefillSeqRef.current = initialQuery.seq;
    setInput(initialQuery.text);
    window.setTimeout(() => textareaRef.current?.focus(), 140);
  }, [initialQuery]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleCopyCode = (key: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput('');
    setVoiceNotice(null);
    textareaRef.current?.focus();
  };

  const sendPrompt = async (rawPrompt: string) => {
    const trimmed = sanitizeTextInput(rawPrompt, 2000, true);
    if (!trimmed || isLoading) return;

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 450) }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const assistantId = `a-${Date.now() + 1}`;
    let hasCreatedAssistant = false;
    let accumulated = '';

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceNotice(null);

    // 0ms safe instant Math Solver (zero eval, works offline immediately)
    const instantMath = solveMathQuery(trimmed, mode);
    if (instantMath) {
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          text: `### ${instantMath.title}\n\n${instantMath.answer}`,
          source: 'math',
        },
      ]);
      return;
    }

    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, 25000);

    try {
      const response = await fetch('/api/ai-doubt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          mode,
          depth,
          languageFocus,
          history: historyPayload,
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            'Could not reach QubitAI right now. Please check your GEMINI_API_KEY in Settings > Secrets.'
        );
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const line = rawEvent
              .split('\n')
              .find((l) => l.startsWith('data: '));
            if (!line) continue;

            const payload = line.slice(6).trim();
            if (payload === '[DONE]') continue;

            let parsed: { delta?: string; error?: string } = {};
            try {
              parsed = JSON.parse(payload) as { delta?: string; error?: string };
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }

            if (parsed.delta) {
              window.clearTimeout(timeoutId);
              accumulated += parsed.delta;

              if (!hasCreatedAssistant) {
                hasCreatedAssistant = true;
                setIsLoading(false);
                setMessages((prev) => [
                  ...prev,
                  {
                    id: assistantId,
                    role: 'assistant',
                    text: accumulated,
                    source: 'live',
                  },
                ]);
              } else {
                const snapshot = accumulated;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, text: snapshot } : m
                  )
                );
              }
            }
          }
        }

        if (!accumulated.trim()) {
          throw new Error('QubitAI returned an empty response. Please try again.');
        }
      } else {
        const data = (await response.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };
        if (!data.reply) {
          throw new Error(data.error || 'Empty response from QubitAI.');
        }
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: 'assistant',
            text: data.reply!,
            source: 'live',
          },
        ]);
      }
    } catch {
      if (hasCreatedAssistant) {
        return;
      }

      // Guaranteed zero-dead-end offline fallback across all subjects
      const fallback = matchAllSubjectKnowledge(trimmed, mode);
      setMessages((prev) => [
        ...prev,
        {
          id: `kb-${Date.now() + 1}`,
          role: 'assistant',
          text: `### ${fallback.title}\n\n${fallback.answer}`,
          source: 'kb',
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleToggleVoice = () => {
    setVoiceNotice(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice('Voice input is not supported in this browser.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = mode === 'hinglish' ? 'en-IN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNotice('Could not capture audio. Check mic permission.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Voice input could not start right now.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(input);
    }
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="min-h-[calc(100vh-11rem)] flex flex-col justify-between pb-6">
      <div className="flex-1 flex flex-col">
        {isEmpty ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col items-center justify-center text-center px-3 py-10 sm:py-14"
          >
            <div className="mb-6">
              <GlowingAiOrb size="lg" thinking={isLoading} />
            </div>

            <span className="font-mono text-xs font-semibold text-[#3F6212] dark:text-[#A3E635] mb-2">
              All-Subject Smart Tutor
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white max-w-xl">
              How can I <span className="ql-editorial-italic">help you</span> today?
            </h1>
            <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] max-w-md">
              Ask Maths, Physics, Chemistry, Biology, History, English, Coding, or Cybersecurity doubts in Hinglish or English.
            </p>
          </motion.div>
        ) : (
          <div className="w-full max-w-3xl mx-auto px-1 sm:px-2 py-4 space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex items-start gap-3 ${isUser ? 'justify-end' : ''}`}
                >
                  {!isUser && (
                    <div className="mt-0.5">
                      {msg.isError ? (
                        <span className="h-8 w-8 rounded-full bg-[#FAFAFA] dark:bg-[#111114] border border-[#09090B]/30 dark:border-white/30 text-[#09090B] dark:text-white flex items-center justify-center">
                          <AlertCircle strokeWidth={1.75} className="h-4 w-4" />
                        </span>
                      ) : (
                        <GlowingAiOrb size="sm" />
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] sm:max-w-[82%] rounded-2xl p-4 border ${
                      isUser
                        ? 'bg-[#09090B] text-white dark:bg-white dark:text-[#09090B] border-transparent text-sm leading-relaxed'
                        : msg.isError
                        ? 'bg-[#FAFAFA] dark:bg-[#111114] border-[#09090B]/25 dark:border-white/25 text-[#09090B] dark:text-white text-sm'
                        : 'bg-[#FAFAFA] dark:bg-[#111114] border-[#E4E4E7] dark:border-white/[0.08] text-[#09090B] dark:text-[#D4D4D8]'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : msg.isError ? (
                      <div className="space-y-3">
                        <p>{msg.text}</p>
                        {msg.retryPrompt && (
                          <button
                            type="button"
                            onClick={() => sendPrompt(msg.retryPrompt!)}
                            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer"
                          >
                            <RefreshCw strokeWidth={2} className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <SafeMessageBody
                          text={msg.text}
                          messageId={msg.id}
                          copiedKey={copiedKey}
                          onCopyCode={handleCopyCode}
                        />
                        {msg.source === 'math' && (
                          <div className="pt-2 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center gap-1.5 font-mono text-[10.5px] text-[#3F6212] dark:text-[#A3E635]">
                            <Calculator strokeWidth={1.75} className="h-3 w-3 shrink-0" />
                            <span>Instant Math Engine • 0ms</span>
                          </div>
                        )}
                        {msg.source === 'kb' && (
                          <div className="pt-2 border-t border-[#E4E4E7] dark:border-white/[0.08] flex items-center gap-1.5 font-mono text-[10.5px] text-[#71717A] dark:text-[#A1A1AA]">
                            <Layers strokeWidth={1.75} className="h-3 w-3 text-[#3F6212] dark:text-[#A3E635] shrink-0" />
                            <span>Answered via Offline Engine • Check API key in Settings &gt; Secrets for Live AI</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <span className="h-8 w-8 rounded-full bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] text-[#09090B] dark:text-white flex items-center justify-center shrink-0 mt-0.5">
                      <User strokeWidth={1.75} className="h-4 w-4" />
                    </span>
                  )}
                </motion.div>
              );
            })}

            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3"
              >
                <GlowingAiOrb size="sm" thinking />
                <div className="px-4 py-3 rounded-2xl bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.08] flex items-center gap-3 text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
                  <QubitBouncingLoader size="sm" tone="lime" label="QubitAI thinking" />
                  <span>Thinking ({mode === 'hinglish' ? 'Hinglish' : 'English'})...</span>
                </div>
              </motion.div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Prompt Input Container with Crisp Lime Focus Border */}
      <div className="w-full max-w-3xl mx-auto px-1 sm:px-2 mt-4 space-y-4">
        <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.1] hover:border-[#A3E635]/60 focus-within:border-[#A3E635] focus-within:shadow-[0_0_24px_rgba(163,230,53,0.18)] transition-all duration-150 p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'hinglish' ? 'english' : 'hinglish'))}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.12] hover:border-[#A3E635] text-[11px] font-mono font-semibold text-[#09090B] dark:text-[#D4D4D8] cursor-pointer transition-colors"
              title="Switch reply language"
            >
              <span>QubitAI · {mode === 'hinglish' ? 'Hinglish' : 'English'}</span>
            </button>

            {languageFocus !== 'auto' && (
              <span className="font-mono text-[11px] font-medium text-[#3F6212] dark:text-[#A3E635]">
                {languageFocus}
              </span>
            )}
          </div>

          <textarea
            ref={textareaRef}
            rows={isEmpty ? 2 : 1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={2000}
            placeholder="Ask any Maths, Science, Coding, or study doubt..."
            className="w-full resize-none bg-transparent text-sm sm:text-base text-[#09090B] dark:text-white placeholder:text-[#71717A] focus:outline-none max-h-40"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNewChat}
                aria-label="New chat"
                title="New chat"
                className="h-9 w-9 rounded-full bg-white dark:bg-[#09090B] hover:border-[#09090B]/40 dark:hover:border-white/30 border border-[#E4E4E7] dark:border-white/[0.12] text-[#09090B] dark:text-[#D4D4D8] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Plus strokeWidth={1.75} className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                aria-label="Mentor preferences"
                title="Mentor preferences"
                className="h-9 w-9 rounded-full bg-white dark:bg-[#09090B] hover:border-[#09090B]/40 dark:hover:border-white/30 border border-[#E4E4E7] dark:border-white/[0.12] text-[#09090B] dark:text-[#D4D4D8] flex items-center justify-center cursor-pointer transition-colors"
              >
                <SlidersHorizontal strokeWidth={1.75} className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                title={isListening ? 'Listening...' : 'Voice input'}
                className={`h-9 w-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                  isListening
                    ? 'bg-[#A3E635] border-[#A3E635] text-[#09090B]'
                    : 'bg-white dark:bg-[#09090B] border-[#E4E4E7] dark:border-white/[0.12] text-[#09090B] dark:text-[#D4D4D8] hover:border-[#09090B]/40 dark:hover:border-white/30'
                }`}
              >
                <AudioLines strokeWidth={1.75} className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={!input.trim() || isLoading}
                onClick={() => sendPrompt(input)}
                aria-label="Send message"
                className="h-9 w-9 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] disabled:opacity-35 flex items-center justify-center cursor-pointer active:scale-[0.94] transition-all ql-focus"
              >
                <ArrowUp strokeWidth={2.5} className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {voiceNotice && (
          <p className="text-center text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
            {voiceNotice}
          </p>
        )}

        {/* 4 Quick Action Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                disabled={isLoading}
                onClick={() => sendPrompt(action.prompt)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.1] hover:border-[#A3E635] text-xs font-medium text-[#09090B] dark:text-[#D4D4D8] disabled:opacity-50 cursor-pointer active:scale-[0.98] transition-all"
              >
                <Icon strokeWidth={1.75} className="h-3.5 w-3.5 text-[#3F6212] dark:text-[#A3E635]" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mentor Preferences Modal */}
      <AnimatePresence>
        {prefsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setPrefsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] p-6 shadow-2xl space-y-5"
            >
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label="Close preferences"
                className="absolute top-4 right-4 h-8 w-8 rounded-full bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] flex items-center justify-center text-[#52525B] dark:text-[#D4D4D8] cursor-pointer"
              >
                <X strokeWidth={1.75} className="h-4 w-4" />
              </button>

              <div>
                <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                  Mentor preferences
                </h2>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                  Choose explanation style and preferred language.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8]">
                  Depth
                </label>
                <div className="space-y-2">
                  {DEPTH_OPTIONS.map((opt) => {
                    const active = depth === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDepth(opt.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#A3E635] bg-[#A3E635]/10'
                            : 'border-[#E4E4E7] bg-[#FAFAFA] dark:border-white/[0.08] dark:bg-[#09090B]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#09090B] dark:text-white">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#09090B] dark:text-[#D4D4D8]">
                  Language focus
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = languageFocus === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguageFocus(lang)}
                        className={`px-3 py-1.5 rounded-full border font-mono text-xs cursor-pointer transition-colors ${
                          active
                            ? 'border-[#A3E635] bg-[#A3E635] text-[#09090B] font-bold'
                            : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] dark:border-white/[0.1] dark:bg-[#09090B] dark:text-[#D4D4D8]'
                        }`}
                      >
                        {lang === 'auto' ? 'Auto' : lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPrefsOpen(false)}
                  className="h-10 px-6 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer active:scale-[0.98] transition-all"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
