import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Binary,
  Command,
  ExternalLink,
  Hash,
  KeyRound,
  Lock,
  Menu,
  Moon,
  Sun,
  Type,
  Workflow,
  X,
} from 'lucide-react';
import { VaultBundle, decodeBundleFragment } from './lib/crypto';
import { CommandItem, CommandPalette } from './components/CommandPalette';
import { EncryptionVault } from './components/modules/EncryptionVault';
import { EncoderHub } from './components/modules/EncoderHub';
import { HashingModule } from './components/modules/HashingModule';
import { PipelineStudio } from './components/modules/PipelineStudio';
import { KeyLab } from './components/modules/KeyLab';
import { TextTransform } from './components/modules/TextTransform';

type ModuleId = 'vault' | 'encoder' | 'hashing' | 'pipeline' | 'keys' | 'transform';

interface ModuleDef {
  id: ModuleId;
  index: string;
  label: string;
  shortLabel: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODULES: ModuleDef[] = [
  {
    id: 'vault',
    index: '01',
    label: 'Encryption Vault',
    shortLabel: 'Vault',
    tagline: 'AES-256-GCM authenticated encryption for text, shareable #cc links, and file containers.',
    icon: Lock,
  },
  {
    id: 'encoder',
    index: '02',
    label: 'Encoder Hub',
    shortLabel: 'Encode',
    tagline: 'Two-way live encoding and auto-detected decoding across 8 standard representations.',
    icon: Binary,
  },
  {
    id: 'hashing',
    index: '03',
    label: 'Hashing & Checksums',
    shortLabel: 'Hash',
    tagline: 'SHA-256/512/384, HMAC, legacy MD5/CRC32, file verification, and constant-time comparison.',
    icon: Hash,
  },
  {
    id: 'pipeline',
    index: '04',
    label: 'Recipe Pipeline',
    shortLabel: 'Pipe',
    tagline: 'Chain encodings, gzip compression, and digests with live step-by-step inspection.',
    icon: Workflow,
  },
  {
    id: 'keys',
    index: '05',
    label: 'Key & Entropy Lab',
    shortLabel: 'Keys',
    tagline: 'CSPRNG API keys, Diceware passphrases, UUID v4, fresh salt/IV pairs, and strength analysis.',
    icon: KeyRound,
  },
  {
    id: 'transform',
    index: '06',
    label: 'Text Transform',
    shortLabel: 'Text',
    tagline: 'Case conversion, identifier formatting, line deduplication, sorting, and live byte counts.',
    icon: Type,
  },
];

function BrandMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M32 7L54 19.5V44.5L32 57L10 44.5V19.5L32 7Z"
        stroke="var(--cc-signal)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="27" r="6.5" stroke="currentColor" strokeWidth="3.5" />
      <path
        d="M29.5 33L28 44H36L34.5 33"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="27" r="2.2" fill="var(--cc-signal)" />
    </svg>
  );
}

export default function App() {
  const [active, setActive] = useState<ModuleId>('vault');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cryptcore_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [toast, setToast] = useState<{ msg: string; tone: 'signal' | 'caution' | 'danger' } | null>(null);
  const [fragmentBundle, setFragmentBundle] = useState<VaultBundle | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cryptcore_theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0d10' : '#f4f5f7');
  }, [theme]);

  // Auto-detect encrypted URL fragment (#cc=...) on load
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#cc=')) {
      const parsed = decodeBundleFragment(hash.slice(4));
      if (parsed) {
        setFragmentBundle(parsed);
        setActive('vault');
      }
    }
  }, []);

  const notify = useCallback(
    (msg: string, tone: 'signal' | 'caution' | 'danger' = 'signal') => {
      setToast({ msg, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.msg === msg ? null : prev));
      }, 2400);
    },
    [],
  );

  // Global keyboard shortcuts (Ctrl/Cmd+K, 1-6 when outside inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setDrawerOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const num = parseInt(e.key, 10);
      if (!e.metaKey && !e.ctrlKey && !e.altKey && num >= 1 && num <= MODULES.length) {
        setActive(MODULES[num - 1].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const commandItems: CommandItem[] = useMemo(
    () => [
      ...MODULES.map((m, i) => ({
        id: m.id,
        group: 'Module',
        label: m.label,
        description: m.tagline,
        shortcut: String(i + 1),
        action: () => setActive(m.id),
      })),
      {
        id: 'toggle-theme',
        group: 'Action',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        description: 'Toggle workbench color theme.',
        action: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      },
    ],
    [theme],
  );

  const currentModule = MODULES.find((m) => m.id === active) ?? MODULES[0];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Instrument Header */}
      <header className="sticky top-0 z-30 h-14 border-b border-line bg-rail/90 backdrop-blur-md flex items-center justify-between px-3 sm:px-5 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open module menu"
            className="lg:hidden p-1.5 rounded-md border border-line bg-surface text-ink-muted hover:text-ink cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActive('vault');
            }}
            className="flex items-center gap-2.5 text-ink shrink-0"
          >
            <BrandMark />
            <span className="font-semibold tracking-tight text-sm sm:text-base">CryptCore</span>
            <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded border border-line text-ink-subtle">
              v2
            </span>
          </a>
          <span className="hidden md:inline-flex items-center gap-1.5 pl-3 ml-1 border-l border-line text-[11px] font-mono text-ink-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-signal" />
            LOCAL ENCLAVE · ZERO UPLOADS
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-line bg-surface text-xs text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer transition-colors"
          >
            <Command className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Jump</span>
            <kbd className="hidden sm:inline px-1 py-0.5 text-[10px] font-mono border border-line rounded bg-rail text-ink-subtle">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="p-1.5 rounded-md border border-line bg-surface text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <a
            href="https://hexaro.name.ng"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-line bg-surface text-xs text-ink-muted hover:text-ink hover:border-line-strong transition-colors"
          >
            Hexaro
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Desktop Rail */}
        <aside className="hidden lg:flex w-64 shrink-0 border-r border-line bg-rail flex-col justify-between p-3">
          <nav aria-label="CryptCore modules" className="space-y-1">
            <div className="px-2.5 pb-2 pt-1 text-[10px] font-mono uppercase tracking-[0.12em] text-ink-subtle">
              Modules
            </div>
            {MODULES.map((m) => {
              const Icon = m.icon;
              const isActive = m.id === active;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActive(m.id)}
                  className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-md text-left transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-surface border-line-strong text-ink'
                      : 'border-transparent text-ink-muted hover:text-ink hover:bg-surface/60'
                  }`}
                >
                  <span
                    className={`w-5 text-[10px] font-mono tabular-nums ${
                      isActive ? 'text-signal font-semibold' : 'text-ink-subtle'
                    }`}
                  >
                    {m.index}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-signal' : 'text-ink-subtle'}`} />
                  <span className="text-sm font-medium truncate">{m.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-line pt-3 px-2.5 space-y-2">
            <p className="text-[11px] font-mono text-ink-subtle leading-relaxed">
              Every hash, cipher, and file operation executes strictly inside your browser&apos;s Web Crypto sandbox.
            </p>
            <p className="text-[10px] font-mono text-ink-subtle/80">
              Press <kbd className="px-1 py-0.5 border border-line rounded bg-surface">1–6</kbd> to switch tools
            </p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <aside className="w-72 max-w-[82vw] h-full bg-rail border-r border-line p-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BrandMark />
                    <span className="font-semibold text-base">CryptCore</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close menu"
                    className="p-1.5 rounded-md border border-line text-ink-muted cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {MODULES.map((m) => {
                    const Icon = m.icon;
                    const isActive = m.id === active;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setActive(m.id);
                          setDrawerOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md border text-left cursor-pointer ${
                          isActive
                            ? 'bg-surface border-line-strong text-ink'
                            : 'border-transparent text-ink-muted'
                        }`}
                      >
                        <span className="text-[10px] font-mono text-ink-subtle">{m.index}</span>
                        <Icon className={`w-4 h-4 ${isActive ? 'text-signal' : 'text-ink-subtle'}`} />
                        <span className="text-sm font-medium">{m.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <a
                href="https://hexaro.name.ng"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-surface text-xs text-ink-muted"
              >
                Back to Hexaro <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </aside>
          </div>
        )}

        {/* Workspace */}
        <main className="flex-1 min-w-0 cc-grid-bg pb-20 lg:pb-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-line">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-signal uppercase tracking-[0.12em]">
                  <span>Module {currentModule.index}</span>
                  <span className="text-ink-subtle">/</span>
                  <span className="text-ink-subtle">Web Crypto API</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink mt-1">
                  {currentModule.label}
                </h1>
                <p className="text-sm text-ink-muted mt-1 max-w-2xl">
                  {currentModule.tagline}
                </p>
              </div>
            </div>

            {active === 'vault' && (
              <EncryptionVault
                initialBundle={fragmentBundle}
                onClearFragment={() => {
                  setFragmentBundle(null);
                  if (window.location.hash.startsWith('#cc=')) {
                    window.history.replaceState(null, '', window.location.pathname);
                  }
                }}
                notify={notify}
              />
            )}
            {active === 'encoder' && <EncoderHub notify={notify} />}
            {active === 'hashing' && <HashingModule />}
            {active === 'pipeline' && <PipelineStudio notify={notify} />}
            {active === 'keys' && <KeyLab />}
            {active === 'transform' && <TextTransform />}

            <footer className="pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-ink-subtle">
              <span>
                © {new Date().getFullYear()} CryptCore · Part of the Hexaro Suite · Built by osayuki
              </span>
              <span>Client-side only · Zero telemetry</span>
            </footer>
          </div>
        </main>
      </div>

      {/* Mobile bottom quick navigation */}
      <nav
        aria-label="Quick module switch"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-rail/95 backdrop-blur-md grid grid-cols-6 px-1 py-1.5"
      >
        {MODULES.map((m) => {
          const Icon = m.icon;
          const isActive = m.id === active;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActive(m.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-md cursor-pointer ${
                isActive ? 'text-signal' : 'text-ink-subtle'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium">{m.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
      />

      {/* Subtle status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-3.5 py-2 rounded-md border text-xs font-mono shadow-lg cc-rise ${
            toast.tone === 'danger'
              ? 'bg-surface border-danger/50 text-danger'
              : toast.tone === 'caution'
              ? 'bg-surface border-caution/50 text-caution'
              : 'bg-surface border-signal/50 text-signal'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
