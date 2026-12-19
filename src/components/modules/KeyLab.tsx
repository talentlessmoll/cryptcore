import React, { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import {
  analyzeEntropy,
  generatePassphrase,
  generateSecret,
  randomBytes,
} from '../../lib/crypto';
import { bytesToBase64, bytesToBase64Url, bytesToHex } from '../../lib/bytes';
import {
  CopyButton,
  FieldLabel,
  Panel,
  SegmentedControl,
  StatusBadge,
} from '../ui/Primitives';

type TokenKind = 'api' | 'hex' | 'base64url' | 'uuid' | 'passphrase';

function buildBatch(
  kind: TokenKind,
  length: number,
  count: number,
  prefix: string,
  opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean },
): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    if (kind === 'uuid') {
      out.push(`${prefix}${crypto.randomUUID()}`);
    } else if (kind === 'hex') {
      out.push(`${prefix}${bytesToHex(randomBytes(Math.max(4, Math.ceil(length / 2))))}`);
    } else if (kind === 'base64url') {
      out.push(`${prefix}${bytesToBase64Url(randomBytes(Math.max(8, length)))}`);
    } else if (kind === 'passphrase') {
      out.push(`${prefix}${generatePassphrase(Math.max(3, Math.min(10, length)), '-', true)}`);
    } else {
      out.push(`${prefix}${generateSecret(length, opts)}`);
    }
  }
  return out;
}

export function KeyLab() {
  const [kind, setKind] = useState<TokenKind>('api');
  const [length, setLength] = useState(32);
  const [count, setCount] = useState(4);
  const [prefix, setPrefix] = useState('hx_live_');
  const [opts, setOpts] = useState({ upper: true, lower: true, digits: true, symbols: false });
  const [seed, setSeed] = useState(0);
  const [probe, setProbe] = useState('');

  const generated = useMemo(
    () => buildBatch(kind, length, count, kind === 'api' || kind === 'hex' ? prefix : '', opts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, length, count, prefix, opts, seed],
  );

  const saltIvPair = useMemo(() => {
    const s = randomBytes(16);
    const iv = randomBytes(12);
    return {
      saltHex: bytesToHex(s),
      saltB64: bytesToBase64(s),
      ivHex: bytesToHex(iv),
      ivB64: bytesToBase64(iv),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const entropy = useMemo(() => analyzeEntropy(probe), [probe]);
  const pct = Math.min(100, Math.round((entropy.bits / 110) * 100));
  const barTone =
    entropy.tone === 'signal'
      ? 'bg-signal'
      : entropy.tone === 'caution'
      ? 'bg-caution'
      : entropy.tone === 'danger'
      ? 'bg-danger'
      : 'bg-line-strong';

  const switchKind = (k: TokenKind) => {
    setKind(k);
    if (k === 'passphrase') setLength(5);
    else if (k === 'base64url') setLength(24);
    else if (k === 'hex') setLength(32);
    else if (k === 'api') setLength(32);
  };

  return (
    <div className="space-y-5 cc-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Generator type"
          value={kind}
          onChange={switchKind}
          options={[
            { value: 'api', label: 'API Key' },
            { value: 'passphrase', label: 'Passphrase' },
            { value: 'hex', label: 'Hex' },
            { value: 'base64url', label: 'Base64URL' },
            { value: 'uuid', label: 'UUID v4' },
          ]}
        />
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-signal text-signal-ink text-xs font-semibold hover:brightness-110 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Regenerate
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {kind !== 'uuid' && (
              <div>
                <FieldLabel htmlFor="key-len">
                  {kind === 'passphrase' ? 'Words' : kind === 'base64url' ? 'Bytes' : 'Length'}
                </FieldLabel>
                <input
                  id="key-len"
                  type="number"
                  min={kind === 'passphrase' ? 3 : 8}
                  max={kind === 'passphrase' ? 10 : 128}
                  value={length}
                  onChange={(e) => setLength(parseInt(e.target.value, 10) || 16)}
                  className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-signal focus:outline-none"
                />
              </div>
            )}
            <div>
              <FieldLabel htmlFor="key-count">Batch Count</FieldLabel>
              <input
                id="key-count"
                type="number"
                min={1}
                max={12}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 1)))}
                className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink tabular-nums focus:border-signal focus:outline-none"
              />
            </div>
            {(kind === 'api' || kind === 'hex') && (
              <div>
                <FieldLabel htmlFor="key-prefix">Prefix</FieldLabel>
                <input
                  id="key-prefix"
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="Optional..."
                  className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink focus:border-signal focus:outline-none"
                />
              </div>
            )}
          </div>

          {kind === 'api' && (
            <div className="flex flex-wrap gap-2">
              {(['upper', 'lower', 'digits', 'symbols'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setOpts((o) => ({ ...o, [k]: !o[k] }))}
                  className={`px-2.5 py-1 rounded-md border text-xs font-mono cursor-pointer transition-colors ${
                    opts[k]
                      ? 'border-signal/50 bg-signal-soft text-signal'
                      : 'border-line bg-rail text-ink-subtle'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <FieldLabel
              right={
                <CopyButton value={generated.join('\n')} label="Copy All" size="xs" />
              }
            >
              CSPRNG Output (`crypto.getRandomValues`)
            </FieldLabel>
            <div className="space-y-2">
              {generated.map((val, i) => (
                <div
                  key={`${seed}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-line bg-rail px-3 py-2"
                >
                  <code className="font-mono text-xs text-ink break-all select-all">{val}</code>
                  <CopyButton value={val} size="xs" className="shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <div className="lg:col-span-5 space-y-4">
          {/* Entropy Analyzer */}
          <Panel className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="entropy-probe">Entropy Analyzer</FieldLabel>
              <StatusBadge tone={entropy.tone}>{entropy.label}</StatusBadge>
            </div>
            <input
              id="entropy-probe"
              type="text"
              value={probe}
              onChange={(e) => setProbe(e.target.value)}
              placeholder="Test any password strength locally..."
              className="w-full rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
            />
            <div className="h-1.5 w-full rounded-full bg-rail overflow-hidden border border-line/60">
              <div className={`h-full transition-all duration-200 ${barTone}`} style={{ width: `${pct}%` }} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md border border-line bg-rail py-2 px-1">
                <div className="text-[10px] font-mono uppercase text-ink-subtle">Entropy</div>
                <div className="text-sm font-mono font-semibold text-ink tabular-nums">
                  {entropy.bits}b
                </div>
              </div>
              <div className="rounded-md border border-line bg-rail py-2 px-1">
                <div className="text-[10px] font-mono uppercase text-ink-subtle">Pool</div>
                <div className="text-sm font-mono font-semibold text-ink tabular-nums">
                  {entropy.poolSize}
                </div>
              </div>
              <div className="rounded-md border border-line bg-rail py-2 px-1">
                <div className="text-[10px] font-mono uppercase text-ink-subtle">GPU est.</div>
                <div className="text-xs font-mono font-semibold text-ink tabular-nums truncate">
                  {entropy.crackTime}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                ['a–z', entropy.hasLower],
                ['A–Z', entropy.hasUpper],
                ['0–9', entropy.hasDigit],
                ['!@#', entropy.hasSymbol],
              ].map(([lbl, ok]) => (
                <span
                  key={lbl as string}
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono ${
                    ok
                      ? 'border-signal/40 bg-signal-soft text-signal'
                      : 'border-line bg-rail text-ink-subtle'
                  }`}
                >
                  {lbl as string}
                </span>
              ))}
            </div>
          </Panel>

          {/* Ready-to-use Salt & IV */}
          <Panel className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <FieldLabel>Fresh Salt &amp; Nonce Pair</FieldLabel>
              <StatusBadge tone="signal">
                <ShieldCheck className="w-3 h-3" /> CSPRNG
              </StatusBadge>
            </div>
            {[
              ['128-bit Salt (hex)', saltIvPair.saltHex],
              ['128-bit Salt (b64)', saltIvPair.saltB64],
              ['96-bit IV (hex)', saltIvPair.ivHex],
              ['96-bit IV (b64)', saltIvPair.ivB64],
            ].map(([label, val]) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-ink-subtle">{label}</span>
                  <CopyButton value={val} size="xs" />
                </div>
                <div className="rounded border border-line bg-rail px-2.5 py-1.5 font-mono text-[11px] text-ink-muted break-all">
                  {val}
                </div>
              </div>
            ))}
          </Panel>
        </div>
      </div>
    </div>
  );
}
