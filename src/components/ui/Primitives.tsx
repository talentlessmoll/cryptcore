import React, { useState, useRef } from 'react';
import { Check, Copy, Upload } from 'lucide-react';

export function CopyButton({
  value,
  label = 'Copy',
  size = 'sm',
  className = '',
  onCopied,
}: {
  value: string;
  label?: string;
  size?: 'xs' | 'sm';
  className?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const sizeCls =
    size === 'xs'
      ? 'px-2 py-1 text-[11px] gap-1'
      : 'px-2.5 py-1.5 text-xs gap-1.5';

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!value}
      aria-label={copied ? 'Copied' : label}
      className={`inline-flex items-center rounded-md border font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        copied
          ? 'border-signal/40 bg-signal-soft text-signal'
          : 'border-line bg-surface-elevated text-ink-muted hover:text-ink hover:border-line-strong'
      } ${sizeCls} ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-surface border border-line rounded-lg ${className}`}
    >
      {children}
    </section>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  right,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <label
        htmlFor={htmlFor}
        className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted"
      >
        {children}
      </label>
      {right}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: {
  value: T;
  onChange: (v: NoInfer<T>) => void;
  options: { value: NoInfer<T>; label: string; icon?: React.ReactNode }[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-0.5 rounded-md border border-line bg-rail ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-surface-elevated text-ink border border-line-strong'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'signal' | 'caution' | 'danger';
  children: React.ReactNode;
}) {
  const toneCls = {
    neutral: 'bg-surface-elevated text-ink-muted border-line',
    signal: 'bg-signal-soft text-signal border-signal/30',
    caution: 'bg-caution-soft text-caution border-caution/30',
    danger: 'bg-danger-soft text-danger border-danger/30',
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-[0.08em] ${toneCls}`}
    >
      {children}
    </span>
  );
}

export function MetricChip({ label, value }: { label: string; value: string | number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-ink-subtle">
      <span className="uppercase tracking-wider">{label}</span>
      <span className="text-ink-muted font-medium">{value}</span>
    </span>
  );
}

export function DropZone({
  onFile,
  accept,
  title,
  subtitle,
  activeFile,
}: {
  onFile: (file: File) => void;
  accept?: string;
  title: string;
  subtitle: string;
  activeFile?: { name: string; meta: string } | null;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={`relative border border-dashed rounded-lg px-4 py-5 text-center transition-colors cursor-pointer ${
        dragging
          ? 'border-signal bg-signal-soft'
          : 'border-line-strong bg-rail/60 hover:border-ink-subtle hover:bg-surface-elevated/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <div className="flex flex-col items-center gap-1.5">
        <Upload className={`w-4 h-4 ${dragging ? 'text-signal' : 'text-ink-muted'}`} />
        <p className="text-sm font-medium text-ink">
          {activeFile ? activeFile.name : title}
        </p>
        <p className="text-xs text-ink-subtle font-mono">
          {activeFile ? activeFile.meta : subtitle}
        </p>
      </div>
    </div>
  );
}
