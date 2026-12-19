import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Sparkles, X } from 'lucide-react';
import {
  EncodingFormat,
  base32ToBytes,
  base64ToBytes,
  binaryToBytes,
  bytesToBase32,
  bytesToBase64,
  bytesToBase64Url,
  bytesToBinary,
  bytesToHex,
  bytesToUtf8,
  detectEncodingFormat,
  escapeHtml,
  formatBytes,
  fromUnicodeEscape,
  hexToBytes,
  toUnicodeEscape,
  unescapeHtml,
  utf8ToBytes,
} from '../../lib/bytes';
import {
  CopyButton,
  FieldLabel,
  MetricChip,
  Panel,
  SegmentedControl,
  StatusBadge,
} from '../ui/Primitives';

const FORMAT_LABELS: Record<EncodingFormat, string> = {
  base64: 'Base64',
  base64url: 'Base64URL',
  base32: 'Base32 (RFC 4648)',
  hex: 'Hexadecimal',
  binary: 'Binary (8-bit)',
  url: 'URL Percent',
  html: 'HTML Entities',
  unicode: 'Unicode Escapes',
};

export function EncoderHub({
  notify,
}: {
  notify: (msg: string, tone?: 'signal' | 'caution' | 'danger') => void;
}) {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('CryptCore // local-first workbench');
  const [hexUpper, setHexUpper] = useState(false);
  const [groupBits, setGroupBits] = useState<8 | 16>(8);
  const [decodeFormat, setDecodeFormat] = useState<EncodingFormat>('base64');

  const inputBytes = useMemo(() => utf8ToBytes(input), [input]);
  const detected = useMemo(() => detectEncodingFormat(input), [input]);

  const encoded = useMemo(() => {
    if (!input) {
      return {
        base64: '',
        base64url: '',
        base32: '',
        hex: '',
        binary: '',
        url: '',
        html: '',
        unicode: '',
      };
    }
    return {
      base64: bytesToBase64(inputBytes),
      base64url: bytesToBase64Url(inputBytes),
      base32: bytesToBase32(inputBytes),
      hex: bytesToHex(inputBytes, hexUpper, groupBits === 8 ? 1 : 2),
      binary: bytesToBinary(inputBytes, groupBits),
      url: encodeURIComponent(input),
      html: escapeHtml(input),
      unicode: toUnicodeEscape(input),
    };
  }, [input, inputBytes, hexUpper, groupBits]);

  const decoded = useMemo(() => {
    if (!input.trim()) return { text: '', error: '', byteLen: 0 };
    try {
      let text = '';
      switch (decodeFormat) {
        case 'base64':
        case 'base64url':
          text = bytesToUtf8(base64ToBytes(input));
          break;
        case 'base32':
          text = bytesToUtf8(base32ToBytes(input));
          break;
        case 'hex':
          text = bytesToUtf8(hexToBytes(input));
          break;
        case 'binary':
          text = bytesToUtf8(binaryToBytes(input));
          break;
        case 'url':
          text = decodeURIComponent(input);
          break;
        case 'html':
          text = unescapeHtml(input);
          break;
        case 'unicode':
          text = fromUnicodeEscape(input);
          break;
      }
      return { text, error: '', byteLen: utf8ToBytes(text).length };
    } catch (e) {
      return {
        text: '',
        error: e instanceof Error ? e.message : 'Unable to decode input with selected format.',
        byteLen: 0,
      };
    }
  }, [input, decodeFormat]);

  const handleAutoDetect = () => {
    if (!detected) {
      notify('Could not auto-detect an encoding format.', 'caution');
      return;
    }
    setMode('decode');
    setDecodeFormat(detected);
    notify(`Detected ${FORMAT_LABELS[detected]}.`, 'signal');
  };

  return (
    <div className="space-y-5 cc-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Encoder direction"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: 'Encode All' },
            { value: 'decode', label: 'Decode' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'encode' && (
            <>
              <button
                type="button"
                onClick={() => setGroupBits((g) => (g === 8 ? 16 : 8))}
                className="px-2.5 py-1.5 rounded-md border border-line bg-surface text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
              >
                Group: {groupBits}-bit
              </button>
              <button
                type="button"
                onClick={() => setHexUpper((u) => !u)}
                className="px-2.5 py-1.5 rounded-md border border-line bg-surface text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
              >
                Hex: {hexUpper ? 'UPPER' : 'lower'}
              </button>
            </>
          )}
          {detected && mode === 'encode' && (
            <button
              type="button"
              onClick={handleAutoDetect}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-signal/30 bg-signal-soft text-signal text-xs font-medium cursor-pointer hover:brightness-110"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Looks like {FORMAT_LABELS[detected]} → Decode
            </button>
          )}
        </div>
      </div>

      {/* Input Panel */}
      <Panel className="p-4 sm:p-5 space-y-3">
        <FieldLabel
          htmlFor="encoder-input"
          right={
            <div className="flex items-center gap-3">
              <MetricChip label="chars" value={input.length} />
              <MetricChip label="bytes" value={inputBytes.length} />
              {input && (
                <button
                  type="button"
                  onClick={() => setInput('')}
                  className="inline-flex items-center gap-1 text-[11px] text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
          }
        >
          {mode === 'encode' ? 'UTF-8 Source Input' : 'Encoded Input'}
        </FieldLabel>
        <textarea
          id="encoder-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            mode === 'encode'
              ? 'Type or paste text to encode into 8 representations simultaneously...'
              : 'Paste Base64, Hex, Binary, URL, Base32, HTML, or Unicode escapes...'
          }
          rows={4}
          className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
        />
      </Panel>

      {mode === 'encode' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {(Object.keys(encoded) as EncodingFormat[]).map((fmt) => {
            const val = encoded[fmt];
            return (
              <Panel key={fmt} className="p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      {FORMAT_LABELS[fmt]}
                    </span>
                    {val && (
                      <span className="text-[10px] font-mono text-ink-subtle tabular-nums">
                        {val.length} ch
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {val && (
                      <button
                        type="button"
                        onClick={() => {
                          setInput(val);
                          setDecodeFormat(fmt);
                          setMode('decode');
                        }}
                        title="Send to Decode"
                        aria-label={`Decode this ${FORMAT_LABELS[fmt]} value`}
                        className="p-1.5 rounded-md border border-line bg-surface-elevated text-ink-subtle hover:text-ink cursor-pointer"
                      >
                        <ArrowDownUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <CopyButton value={val} size="xs" />
                  </div>
                </div>
                <div className="rounded-md border border-line bg-rail px-3 py-2.5 font-mono text-xs text-ink-muted break-all max-h-32 overflow-y-auto min-h-[3.25rem] select-all">
                  {val || <span className="text-ink-subtle italic">Waiting for input</span>}
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(FORMAT_LABELS) as EncodingFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setDecodeFormat(fmt)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                    decodeFormat === fmt
                      ? 'border-signal/50 bg-signal-soft text-signal'
                      : 'border-line bg-rail text-ink-muted hover:text-ink'
                  }`}
                >
                  {FORMAT_LABELS[fmt]}
                </button>
              ))}
            </div>
            {detected && detected !== decodeFormat && (
              <button
                type="button"
                onClick={() => setDecodeFormat(detected)}
                className="cursor-pointer"
              >
                <StatusBadge tone="caution">
                  Auto-detected: {FORMAT_LABELS[detected]} (Switch)
                </StatusBadge>
              </button>
            )}
          </div>

          <div>
            <FieldLabel
              htmlFor="decoder-output"
              right={
                <div className="flex items-center gap-2">
                  {!decoded.error && decoded.text && (
                    <MetricChip label="out" value={formatBytes(decoded.byteLen)} />
                  )}
                  <CopyButton value={decoded.text} label="Copy Text" size="xs" />
                </div>
              }
            >
              Decoded UTF-8 Output
            </FieldLabel>
            {decoded.error ? (
              <div className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-3 font-mono text-xs text-danger">
                {decoded.error}
              </div>
            ) : (
              <textarea
                id="decoder-output"
                readOnly
                value={decoded.text}
                placeholder="Decoded plaintext appears here..."
                rows={5}
                className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none resize-y"
              />
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
