import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import {
  HashAlgorithm,
  computeDigest,
  computeHmac,
  formatDigest,
} from '../../lib/crypto';
import { constantTimeEqual, formatBytes, utf8ToBytes } from '../../lib/bytes';
import {
  CopyButton,
  DropZone,
  FieldLabel,
  Panel,
  SegmentedControl,
  StatusBadge,
} from '../ui/Primitives';

const ALGOS: { id: HashAlgorithm; bits: string; legacy?: boolean }[] = [
  { id: 'SHA-256', bits: '256-bit' },
  { id: 'SHA-512', bits: '512-bit' },
  { id: 'SHA-384', bits: '384-bit' },
  { id: 'SHA-1', bits: '160-bit', legacy: true },
  { id: 'MD5', bits: '128-bit', legacy: true },
  { id: 'CRC32', bits: '32-bit', legacy: true },
];

export function HashingModule() {
  const [source, setSource] = useState<'text' | 'file'>('text');
  const [input, setInput] = useState('hexaro.name.ng');
  const [salt, setSalt] = useState('');
  const [hmacKey, setHmacKey] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [outputFmt, setOutputFmt] = useState<'hex' | 'HEX' | 'base64'>('hex');
  const [expected, setExpected] = useState('');

  const [digests, setDigests] = useState<Record<string, string>>({});
  const [hmacs, setHmacs] = useState<{ sha256: string; sha512: string }>({
    sha256: '',
    sha512: '',
  });
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      let bytes: Uint8Array | null = null;
      if (source === 'text') {
        if (!input) {
          setDigests({});
          setHmacs({ sha256: '', sha512: '' });
          return;
        }
        bytes = utf8ToBytes(input + salt);
      } else {
        if (!file) {
          setDigests({});
          setHmacs({ sha256: '', sha512: '' });
          return;
        }
        setComputing(true);
        const buf = await file.arrayBuffer();
        bytes = new Uint8Array(buf);
      }

      const next: Record<string, string> = {};
      for (const a of ALGOS) {
        const res = await computeDigest(bytes, a.id);
        next[a.id] = formatDigest(res, outputFmt);
      }
      if (!cancelled) {
        setDigests(next);
        if (hmacKey) {
          const h256 = await computeHmac(bytes, hmacKey, 'SHA-256');
          const h512 = await computeHmac(bytes, hmacKey, 'SHA-512');
          if (!cancelled) {
            setHmacs({
              sha256: formatDigest(h256, outputFmt),
              sha512: formatDigest(h512, outputFmt),
            });
          }
        } else {
          setHmacs({ sha256: '', sha512: '' });
        }
        setComputing(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [source, input, salt, file, outputFmt, hmacKey]);

  const normalizedExpected = expected.trim();
  const matchedAlgo = normalizedExpected
    ? [
        ...Object.entries(digests),
        ...(hmacs.sha256 ? [['HMAC-SHA256', hmacs.sha256] as const] : []),
        ...(hmacs.sha512 ? [['HMAC-SHA512', hmacs.sha512] as const] : []),
      ].find(([, val]) =>
        constantTimeEqual(
          outputFmt === 'base64' ? val : val.toLowerCase(),
          outputFmt === 'base64' ? normalizedExpected : normalizedExpected.toLowerCase(),
        ),
      )?.[0]
    : null;

  return (
    <div className="space-y-5 cc-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Hash input source"
          value={source}
          onChange={setSource}
          options={[
            { value: 'text', label: 'Text Input' },
            { value: 'file', label: 'File Checksum' },
          ]}
        />
        <SegmentedControl
          ariaLabel="Digest format"
          value={outputFmt}
          onChange={setOutputFmt}
          options={[
            { value: 'hex', label: 'hex' },
            { value: 'HEX', label: 'HEX' },
            { value: 'base64', label: 'base64' },
          ]}
        />
      </div>

      {/* Input & Optional Keys */}
      <Panel className="p-4 sm:p-5 space-y-4">
        {source === 'text' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <FieldLabel
                htmlFor="hash-input"
                right={
                  <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                    {formatBytes(utf8ToBytes(input).length)}
                  </span>
                }
              >
                Input Data
              </FieldLabel>
              <textarea
                id="hash-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={4}
                placeholder="Type or paste data to fingerprint..."
                className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
              />
            </div>
            <div className="space-y-3">
              <div>
                <FieldLabel htmlFor="hash-salt">Optional Salt (appended)</FieldLabel>
                <input
                  id="hash-salt"
                  type="text"
                  value={salt}
                  onChange={(e) => setSalt(e.target.value)}
                  placeholder="Append salt..."
                  className="w-full rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel htmlFor="hash-hmac">HMAC Secret Key</FieldLabel>
                <input
                  id="hash-hmac"
                  type="text"
                  value={hmacKey}
                  onChange={(e) => setHmacKey(e.target.value)}
                  placeholder="Enable HMAC-SHA256 / 512..."
                  className="w-full rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
            <div className="lg:col-span-2">
              <DropZone
                onFile={setFile}
                title="Drop any file to compute local checksums"
                subtitle="SHA-256, SHA-512, SHA-384, SHA-1, MD5 & CRC32 — zero uploads"
                activeFile={
                  file
                    ? {
                        name: file.name,
                        meta: `${formatBytes(file.size)}${computing ? ' · hashing...' : ' · verified locally'}`,
                      }
                    : null
                }
              />
            </div>
            <div>
              <FieldLabel htmlFor="file-hmac">Optional HMAC Secret</FieldLabel>
              <input
                id="file-hmac"
                type="text"
                value={hmacKey}
                onChange={(e) => setHmacKey(e.target.value)}
                placeholder="Authenticate file digest..."
                className="w-full rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Constant-time verifier */}
        <div className="pt-3 border-t border-line">
          <FieldLabel
            htmlFor="hash-verify"
            right={
              normalizedExpected ? (
                matchedAlgo ? (
                  <StatusBadge tone="signal">
                    <CheckCircle2 className="w-3 h-3" /> Match · {matchedAlgo}
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="danger">
                    <XCircle className="w-3 h-3" /> No Match
                  </StatusBadge>
                )
              ) : (
                <span className="text-[10px] font-mono text-ink-subtle uppercase tracking-wider">
                  Constant-time compare
                </span>
              )
            }
          >
            Verify Expected Checksum
          </FieldLabel>
          <input
            id="hash-verify"
            type="text"
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Paste an expected SHA-256 / MD5 / CRC32 / HMAC digest to verify..."
            className={`w-full rounded-md border bg-rail px-3.5 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:outline-none ${
              !normalizedExpected
                ? 'border-line focus:border-signal'
                : matchedAlgo
                ? 'border-signal/60'
                : 'border-danger/60'
            }`}
          />
        </div>
      </Panel>

      {/* Digest Results */}
      <div className="space-y-2.5">
        {ALGOS.map((a) => {
          const val = digests[a.id] || '';
          const isMatch = matchedAlgo === a.id;
          return (
            <Panel
              key={a.id}
              className={`p-4 flex flex-col gap-2 ${isMatch ? 'border-signal/60 bg-signal-soft/30' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold font-mono text-ink">{a.id}</span>
                  <span className="text-[10px] font-mono text-ink-subtle">{a.bits}</span>
                  {a.legacy && (
                    <StatusBadge tone="caution">
                      <ShieldAlert className="w-3 h-3" /> Legacy
                    </StatusBadge>
                  )}
                  {isMatch && <StatusBadge tone="signal">Verified Match</StatusBadge>}
                </div>
                <CopyButton value={val} size="xs" />
              </div>
              <div className="font-mono text-xs text-ink-muted break-all select-all">
                {val || <span className="text-ink-subtle italic">Awaiting input</span>}
              </div>
            </Panel>
          );
        })}

        {hmacKey && (
          <>
            {(['sha256', 'sha512'] as const).map((k) => {
              const label = k === 'sha256' ? 'HMAC-SHA256' : 'HMAC-SHA512';
              const val = hmacs[k];
              const isMatch = matchedAlgo === label;
              return (
                <Panel
                  key={label}
                  className={`p-4 flex flex-col gap-2 ${isMatch ? 'border-signal/60 bg-signal-soft/30' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold font-mono text-ink">{label}</span>
                      <StatusBadge tone="signal">Keyed MAC</StatusBadge>
                    </div>
                    <CopyButton value={val} size="xs" />
                  </div>
                  <div className="font-mono text-xs text-ink-muted break-all select-all">
                    {val || <span className="text-ink-subtle italic">Awaiting input</span>}
                  </div>
                </Panel>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
