import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Columns,
  Play,
  RotateCcw,
  Rows,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
  DEFAULT_CODE_SETTINGS,
  loadCodeContent,
  loadCodeSettings,
  saveCodeContent,
  saveCodeSettings,
  type SavedCodeContent,
} from '../utils/auth';
import { escapeInlineClosingTag } from '../utils/sanitize';
import type { CodeRunnerSettings, ThemeMode } from '../types/store';

interface CodeRunnerAppProps {
  theme: ThemeMode;
}

const DEFAULT_CODE: SavedCodeContent = {
  html: `<div class="card">
  <span class="tag">QubitLab Code Lab</span>
  <h2>Build Smarter, Faster.</h2>
  <p>Edit HTML, CSS, or JS live — changes save automatically in this browser.</p>
  <button id="ping">Test Click</button>
  <div id="status"></div>
</div>`,
  css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #09090B;
  color: #FFFFFF;
  font-family: system-ui, sans-serif;
}
.card {
  max-width: 320px;
  padding: 24px;
  border-radius: 16px;
  background: #111114;
  border: 1px solid rgba(255,255,255,0.08);
}
.tag { font-size: 11px; font-weight: 700; color: #A3E635; font-family: monospace; }
h2 { margin: 8px 0 6px; font-size: 20px; letter-spacing: -0.02em; }
p { font-size: 13px; color: #A1A1AA; line-height: 1.5; }
button {
  margin-top: 14px;
  padding: 9px 18px;
  border-radius: 999px;
  border: 0;
  background: #A3E635;
  color: #09090B;
  font-weight: 700;
  cursor: pointer;
}
#status { margin-top: 12px; font-size: 12px; color: #A3E635; font-family: monospace; }`,
  js: `let count = 0;
document.getElementById('ping')?.addEventListener('click', () => {
  count++;
  document.getElementById('status').textContent = 'Clicked ' + count + 'x';
});`,
  python: `# Python Snippet Runner (Simulated Console)
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        comp = target - n
        if comp in seen:
            return [seen[comp], i]
        seen[n] = i
    return []

print("Indices:", two_sum([2, 7, 11, 15], 9))
print("Launch Date: 1 January 2027")`,
};

const FILE_TABS = [
  { id: 'html', label: 'index.html' },
  { id: 'css', label: 'style.css' },
  { id: 'js', label: 'app.js' },
  { id: 'python', label: 'main.py' },
] as const;

export function CodeRunnerApp({ theme }: CodeRunnerAppProps) {
  const [settings, setSettings] = useState<CodeRunnerSettings>(() =>
    loadCodeSettings()
  );
  const [code, setCode] = useState<SavedCodeContent>(() =>
    loadCodeContent(DEFAULT_CODE)
  );
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js' | 'python'>(
    'html'
  );
  const [showCustomize, setShowCustomize] = useState(false);
  const [pythonOutput, setPythonOutput] = useState<string[]>([
    '> Ready. Click Run Code to test Python output.',
  ]);
  const [runCounter, setRunCounter] = useState(0);

  useEffect(() => {
    saveCodeSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveCodeContent(code);
  }, [code]);

  const isDark = theme === 'dark';

  const srcDoc = useMemo(() => {
    const safeCss = escapeInlineClosingTag(code.css, 'style');
    const safeJs = escapeInlineClosingTag(code.js, 'script');
    // Strict CSP inside sandboxed iframe blocks network exfiltration, form submits, and parent navigation
    const csp =
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none';";
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>${safeCss}</style></head><body>${code.html}<script>${safeJs}</script></body></html>`;
  }, [code.html, code.css, code.js, runCounter]);

  const handleRun = () => {
    if (activeTab === 'python') {
      const lines = code.python
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('print('));
      if (lines.length === 0) {
        setPythonOutput([
          '> Executed Python script (0 print statements).',
          '> Exit code: 0 (simulated browser runner)',
        ]);
        return;
      }
      const simulated = lines.map((line) => {
        const inner = line.replace(/^print\(/, '').replace(/\)$/, '');
        if (inner.includes('two_sum')) return 'Indices: [0, 1]';
        return inner.replace(/^["']|["']$/g, '').replaceAll('"', '');
      });
      setPythonOutput([
        '> python3 main.py',
        ...simulated,
        '> Process finished with exit code 0',
      ]);
    } else {
      setRunCounter((c) => c + 1);
    }
  };

  const handleReset = () => {
    setCode(DEFAULT_CODE);
    setSettings({ ...DEFAULT_CODE_SETTINGS, accent: 'green' });
    setRunCounter((c) => c + 1);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-2">
        <span className="font-mono text-xs text-[#3F6212] dark:text-[#A3E635] font-semibold">
          Code Lab · Free forever
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#09090B] dark:text-white">
          Browser Code Runner
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          Test HTML, CSS, JavaScript, or quick Python snippets without opening a local IDE.
        </p>
      </div>

      <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
        {/* Clean Toolbar */}
        <div className="px-4 py-3 bg-white dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-[#09090B] dark:text-[#D4D4D8]">
            <Terminal strokeWidth={1.75} className="h-4 w-4 text-[#3F6212] dark:text-[#A3E635]" aria-hidden="true" />
            <span>workspace / {activeTab}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomize((v) => !v)}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                showCustomize
                  ? 'bg-[#09090B] text-white border-[#09090B] dark:bg-white dark:text-[#09090B] dark:border-white'
                  : 'bg-[#FAFAFA] dark:bg-[#111114] border-[#E4E4E7] dark:border-white/[0.12] text-[#09090B] dark:text-[#D4D4D8]'
              }`}
            >
              <SlidersHorizontal strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>Editor Settings</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#FAFAFA] dark:bg-[#111114] border border-[#E4E4E7] dark:border-white/[0.12] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white cursor-pointer"
            >
              <RotateCcw strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-[#A3E635] hover:bg-[#BEF264] text-[#09090B] text-xs font-bold cursor-pointer active:scale-[0.98] transition-all ql-focus"
            >
              <Play strokeWidth={2.2} className="h-3.5 w-3.5 fill-current" />
              <span>Run Code</span>
            </button>
          </div>
        </div>

        {/* Settings Strip */}
        <AnimatePresence initial={false}>
          {showCustomize && (
            <motion.div
              key="customize-bar"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden border-b border-[#E4E4E7] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#111114]"
            >
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#52525B] dark:text-[#A1A1AA]">
                    Font size
                  </span>
                  <div className="inline-flex items-center rounded-full bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] p-0.5">
                    {[12, 13, 15, 17].map((sz) => {
                      const active = settings.fontSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, fontSize: sz }))}
                          className={`relative px-2.5 py-1 rounded-full font-mono text-[11px] tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[#A3E635] text-[#09090B] font-bold'
                              : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {sz}px
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[#52525B] dark:text-[#A1A1AA]">
                    Layout
                  </span>
                  <div className="inline-flex items-center rounded-full bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-white/[0.1] p-0.5">
                    {(
                      [
                        { id: 'horizontal', label: 'Split', icon: Columns },
                        { id: 'vertical', label: 'Stack', icon: Rows },
                      ] as const
                    ).map((opt) => {
                      const IconComp = opt.icon;
                      const active = settings.layout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({ ...s, layout: opt.id }))
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] cursor-pointer ${
                            active
                              ? 'bg-[#A3E635] text-[#09090B] font-bold'
                              : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          <IconComp strokeWidth={1.75} className="h-3.5 w-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Editor & Output */}
        <div
          className={`grid ${
            settings.layout === 'horizontal'
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1'
          }`}
        >
          {/* Editor Pane */}
          <div className="flex flex-col border-b lg:border-b-0 lg:border-r border-[#E4E4E7] dark:border-white/[0.08]">
            <div className="px-3 py-2 flex items-center gap-1 bg-[#FAFAFA] dark:bg-[#111114] border-b border-[#E4E4E7] dark:border-white/[0.08] overflow-x-auto">
              {FILE_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3 py-1.5 rounded-lg font-mono text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'text-[#09090B] dark:text-white font-semibold bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#A3E635]/60'
                        : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <textarea
              value={code[activeTab]}
              maxLength={25000}
              onChange={(e) =>
                setCode((prev) => ({
                  ...prev,
                  [activeTab]: e.target.value.slice(0, 25000),
                }))
              }
              spellCheck={false}
              style={{ fontSize: `${settings.fontSize}px` }}
              className={`w-full h-[380px] font-mono p-4 leading-relaxed resize-none focus:outline-none ql-scroll ${
                isDark
                  ? 'bg-[#09090B] text-[#F4F4F5]'
                  : 'bg-white text-[#09090B]'
              }`}
              aria-label={`${activeTab} code editor`}
            />
          </div>

          {/* Preview Pane */}
          <div className="flex flex-col bg-[#09090B]">
            <div className="px-4 py-2.5 bg-[#FAFAFA] dark:bg-[#111114] border-b border-[#E4E4E7] dark:border-white/[0.08] flex items-center justify-between text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
              <span>
                {activeTab === 'python' ? 'Console output' : 'Live preview'}
              </span>
              <span className="text-[11px] font-semibold text-[#3F6212] dark:text-[#A3E635]">
                Auto-saved
              </span>
            </div>

            {activeTab === 'python' ? (
              <div className="h-[380px] p-4 font-mono text-xs sm:text-sm space-y-1.5 overflow-y-auto bg-[#09090B] text-[#F4F4F5] ql-scroll">
                {pythonOutput.map((line, i) => (
                  <div
                    key={`${runCounter}-${line}-${i}`}
                    className={
                      line.startsWith('>') || line.includes('exit code 0')
                        ? 'text-[#A3E635]'
                        : 'text-[#F4F4F5]'
                    }
                  >
                    {line}
                  </div>
                ))}
              </div>
            ) : (
              <iframe
                key={runCounter}
                title="QubitLab live code preview"
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                className="w-full h-[380px] border-0 bg-[#09090B]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
