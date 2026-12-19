import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileLock2,
  Link2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unlock,
  AlertTriangle,
} from 'lucide-react';
import {
  OWASP_PRESETS,
  VaultBundle,
  analyzeEntropy,
  decryptFile,
  decryptText,
  encodeBundleFragment,
  encryptFile,
  encryptText,
  generatePassphrase,
  generateSecret,
} from '../../lib/crypto';
import { formatBytes } from '../../lib/bytes';
import {
  CopyButton,
  DropZone,
  FieldLabel,
  Panel,
  SegmentedControl,
  StatusBadge,
} from '../ui/Primitives';

type VaultTarget = 'text' | 'file';
type VaultMode = 'encrypt' | 'decrypt';

export function EncryptionVault({
  initialBundle,
  onClearFragment,
  notify,
}: {
  initialBundle: VaultBundle | null;
  onClearFragment: () => void;
  notify: (msg: string, tone?: 'signal' | 'caution' | 'danger') => void;
}) {
  const [target, setTarget] = useState<VaultTarget>('text');
  const [mode, setMode] = useState<VaultMode>(initialBundle ? 'decrypt' : 'encrypt');

  const [input, setInput] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [iterations, setIterations] = useState<number>(310_000);
  const [useCustomSalt, setUseCustomSalt] = useState(false);
  const [customSalt, setCustomSalt] = useState('');
  const [saltEncoding, setSaltEncoding] = useState<'utf8' | 'base64'>('base64');
  const [iv, setIv] = useState('');

  const [bundleText, setBundleText] = useState('');
  const [output, setOutput] = useState('');
  const [lastBundle, setLastBundle] = useState<VaultBundle | null>(null);
  const [shareUrl, setShareUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(false);

  // File encryption state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileResult, setFileResult] = useState<{ blob: Blob; filename: string; meta: string } | null>(null);

  useEffect(() => {
    if (initialBundle) {
      setTarget('text');
      setMode('decrypt');
      setInput(initialBundle.ciphertext);
      setCustomSalt(initialBundle.salt);
      setSaltEncoding(initialBundle.saltEncoding ?? 'utf8');
      setUseCustomSalt(true);
      setIv(initialBundle.iv);
      setIterations(initialBundle.iterations);
      setBundleText(JSON.stringify(initialBundle, null, 2));
      notify('Loaded encrypted bundle from URL fragment.', 'signal');
    }
  }, [initialBundle, notify]);

  const entropy = useMemo(() => analyzeEntropy(passphrase), [passphrase]);

  const triggerFlash = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 450);
  };

  const applyBundleJson = (raw: string) => {
    setBundleText(raw);
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.ciphertext) setInput(parsed.ciphertext);
      if (parsed.salt) {
        setCustomSalt(parsed.salt);
        setSaltEncoding(parsed.saltEncoding ?? 'utf8');
        setUseCustomSalt(true);
      }
      if (parsed.iv) setIv(parsed.iv);
      if (parsed.iterations) setIterations(Number(parsed.iterations) || 100_000);
      setError('');
      notify('Bundle fields populated.', 'signal');
    } catch {
      // ignore until valid JSON
    }
  };

  const handleGeneratePass = (kind: 'words' | 'chars') => {
    const val =
      kind === 'words'
        ? generatePassphrase(5, '-', true)
        : generateSecret(28, { upper: true, lower: true, digits: true, symbols: true });
    setPassphrase(val);
    setShowPass(true);
  };

  const handleTextRun = async () => {
    setError('');
    if (!input) {
      setError(mode === 'encrypt' ? 'Enter plaintext to encrypt.' : 'Paste ciphertext or a bundle JSON.');
      return;
    }
    if (!passphrase) {
      setError('Enter or generate a passphrase.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'encrypt') {
        const bundle = await encryptText(input, passphrase, {
          iterations,
          saltOverride: useCustomSalt ? customSalt : undefined,
        });
        const json = JSON.stringify(bundle, null, 2);
        setLastBundle(bundle);
        setOutput(bundle.ciphertext);
        setBundleText(json);
        setIv(bundle.iv);
        setShareUrl(`${window.location.origin}/#cc=${encodeBundleFragment(bundle)}`);
        triggerFlash();
        notify('Encrypted with AES-256-GCM.', 'signal');
      } else {
        const bundle: VaultBundle = {
          ciphertext: input.trim(),
          salt: customSalt,
          saltEncoding,
          iv: iv.trim(),
          iterations,
        };
        if (!bundle.salt || !bundle.iv) {
          throw new Error('Salt and IV are required. Paste the full JSON bundle above to auto-fill.');
        }
        const plain = await decryptText(bundle, passphrase);
        setOutput(plain);
        triggerFlash();
        notify('Decrypted and authentication tag verified.', 'signal');
      }
    } catch (e) {
      const msg = e instanceof Error && e.message && e.name !== 'OperationError'
        ? e.message
        : 'Decryption failed — wrong passphrase, salt, IV, or modified ciphertext.';
      setError(msg);
      notify('Operation failed.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleFileRun = async () => {
    setError('');
    if (!selectedFile) {
      setError('Select or drop a file first.');
      return;
    }
    if (!passphrase) {
      setError('Enter or generate a passphrase.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'encrypt') {
        const res = await encryptFile(selectedFile, passphrase, iterations);
        setFileResult({
          blob: res.blob,
          filename: res.filename,
          meta: `${formatBytes(selectedFile.size)} → ${formatBytes(res.blob.size)} encrypted container`,
        });
        notify('File encrypted. Ready to download.', 'signal');
      } else {
        const res = await decryptFile(selectedFile, passphrase);
        setFileResult({
          blob: res.blob,
          filename: res.filename,
          meta: `Restored ${res.filename} (${formatBytes(res.originalSize)})`,
        });
        notify('File decrypted and verified.', 'signal');
      }
    } catch (e) {
      const msg = e instanceof Error && e.name !== 'OperationError'
        ? e.message
        : 'Could not decrypt file — check passphrase or container integrity.';
      setError(msg);
      notify('File operation failed.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const downloadFileResult = () => {
    if (!fileResult) return;
    const url = URL.createObjectURL(fileResult.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileResult.filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePanic = () => {
    setInput('');
    setPassphrase('');
    setCustomSalt('');
    setIv('');
    setBundleText('');
    setOutput('');
    setLastBundle(null);
    setShareUrl('');
    setSelectedFile(null);
    setFileResult(null);
    setError('');
    setUseCustomSalt(false);
    setSaltEncoding('base64');
    onClearFragment();
    notify('Vault memory cleared.', 'caution');
  };

  const entropyPct = Math.min(100, Math.round((entropy.bits / 110) * 100));
  const barTone =
    entropy.tone === 'signal'
      ? 'bg-signal'
      : entropy.tone === 'caution'
      ? 'bg-caution'
      : entropy.tone === 'danger'
      ? 'bg-danger'
      : 'bg-line-strong';

  return (
    <div className="space-y-5 cc-rise">
      {/* Control strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            ariaLabel="Vault mode"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError('');
              setOutput('');
              setFileResult(null);
            }}
            options={[
              { value: 'encrypt', label: 'Encrypt', icon: <Lock className="w-3.5 h-3.5" /> },
              { value: 'decrypt', label: 'Decrypt', icon: <Unlock className="w-3.5 h-3.5" /> },
            ]}
          />
          <SegmentedControl
            ariaLabel="Vault target"
            value={target}
            onChange={(v) => {
              setTarget(v);
              setError('');
              setFileResult(null);
            }}
            options={[
              { value: 'text', label: 'Text & Link' },
              { value: 'file', label: 'File Container', icon: <FileLock2 className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>
        <button
          type="button"
          onClick={handlePanic}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-danger/30 bg-danger-soft text-danger text-xs font-semibold hover:bg-danger hover:text-white transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Vault
        </button>
      </div>

      {/* Main split workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Input + Passphrase */}
        <Panel className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          {target === 'text' ? (
            <>
              {mode === 'decrypt' && (
                <div>
                  <FieldLabel htmlFor="vault-bundle-import">
                    Bundle JSON (auto-fills ciphertext, salt, IV &amp; iterations)
                  </FieldLabel>
                  <textarea
                    id="vault-bundle-import"
                    value={bundleText}
                    onChange={(e) => applyBundleJson(e.target.value)}
                    placeholder='{"ciphertext":"...","salt":"...","iv":"...","iterations":310000}'
                    rows={3}
                    className="w-full rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
                  />
                </div>
              )}

              <div>
                <FieldLabel
                  htmlFor="vault-input"
                  right={
                    <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                      {formatBytes(new TextEncoder().encode(input).length)}
                    </span>
                  }
                >
                  {mode === 'encrypt' ? 'Plaintext Message' : 'Ciphertext (Base64)'}
                </FieldLabel>
                <textarea
                  id="vault-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleTextRun();
                  }}
                  placeholder={
                    mode === 'encrypt'
                      ? 'Type or paste sensitive text to seal locally...'
                      : 'Paste Base64 ciphertext (or use Bundle JSON above)...'
                  }
                  rows={6}
                  className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
                />
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <FieldLabel>
                {mode === 'encrypt' ? 'Source File' : 'Encrypted Container (.cryptcore)'}
              </FieldLabel>
              <DropZone
                onFile={(f) => {
                  setSelectedFile(f);
                  setFileResult(null);
                  setError('');
                }}
                accept={mode === 'decrypt' ? '.cryptcore,application/octet-stream' : undefined}
                title={
                  mode === 'encrypt'
                    ? 'Drop any file to encrypt locally'
                    : 'Drop a .cryptcore file to decrypt'
                }
                subtitle="Processed 100% in memory via Web Crypto AES-256-GCM"
                activeFile={
                  selectedFile
                    ? {
                        name: selectedFile.name,
                        meta: `${formatBytes(selectedFile.size)} · ${selectedFile.type || 'binary'}`,
                      }
                    : null
                }
              />
            </div>
          )}

          {/* Passphrase with CSPRNG generators & entropy meter */}
          <div className="pt-1 space-y-2">
            <FieldLabel
              htmlFor="vault-pass"
              right={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGeneratePass('words')}
                    className="inline-flex items-center gap-1 text-[11px] text-signal hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Passphrase
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGeneratePass('chars')}
                    className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink hover:underline cursor-pointer"
                  >
                    Random key
                  </button>
                </div>
              }
            >
              Passphrase
            </FieldLabel>
            <div className="relative">
              <input
                id="vault-pass"
                type={showPass ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                autoComplete="new-password"
                placeholder="Enter secret passphrase..."
                className="w-full rounded-md border border-line bg-rail pl-3.5 pr-10 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide passphrase' : 'Show passphrase'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-ink cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="h-1 w-full rounded-full bg-rail overflow-hidden border border-line/60">
                <div
                  className={`h-full transition-all duration-200 ${barTone}`}
                  style={{ width: `${entropyPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-subtle">
                <span>
                  Strength: <strong className="text-ink-muted">{entropy.label}</strong>
                </span>
                <span>
                  {entropy.bits} bits · Est. crack: {entropy.crackTime}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-xs text-danger"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={target === 'text' ? handleTextRun : handleFileRun}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-signal text-signal-ink font-semibold text-sm py-2.5 px-4 hover:brightness-110 active:brightness-95 transition cursor-pointer disabled:opacity-60"
          >
            {mode === 'encrypt' ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            <span>
              {busy
                ? mode === 'encrypt'
                  ? 'Deriving key & encrypting...'
                  : 'Deriving key & decrypting...'
                : mode === 'encrypt'
                ? target === 'text'
                  ? 'Encrypt Text'
                  : 'Encrypt File'
                : target === 'text'
                ? 'Decrypt Text'
                : 'Decrypt File'}
            </span>
          </button>
        </Panel>

        {/* Right: Parameters & Status */}
        <Panel className="lg:col-span-5 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Cipher Parameters
              </h3>
              <p className="text-[11px] font-mono text-ink-subtle mt-0.5">
                AES-256-GCM · PBKDF2-HMAC-SHA256
              </p>
            </div>
            <StatusBadge tone="signal">
              <ShieldCheck className="w-3 h-3" /> Authenticated
            </StatusBadge>
          </div>

          <div className="space-y-2">
            <FieldLabel>Key Derivation Cost (Iterations)</FieldLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {OWASP_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setIterations(p.value)}
                  className={`px-2 py-2 rounded-md border text-[11px] font-mono transition-colors cursor-pointer ${
                    iterations === p.value
                      ? 'border-signal/50 bg-signal-soft text-signal font-semibold'
                      : 'border-line bg-rail text-ink-muted hover:text-ink'
                  }`}
                >
                  {p.label.split(' · ')[0]}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1000}
              step={10000}
              value={iterations}
              aria-label="Custom PBKDF2 iterations"
              onChange={(e) => setIterations(Math.max(1000, parseInt(e.target.value, 10) || 1000))}
              className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink focus:border-signal focus:outline-none tabular-nums"
            />
          </div>

          {target === 'text' && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-muted">Salt strategy</span>
                <button
                  type="button"
                  onClick={() => setUseCustomSalt((v) => !v)}
                  className="text-[11px] font-mono text-signal hover:underline cursor-pointer"
                >
                  {useCustomSalt ? 'Switch to random 128-bit' : 'Use custom / legacy salt'}
                </button>
              </div>
              {useCustomSalt || mode === 'decrypt' ? (
                <div className="grid grid-cols-1 gap-2.5">
                  <div>
                    <FieldLabel
                      htmlFor="vault-salt"
                      right={
                        <button
                          type="button"
                          onClick={() =>
                            setSaltEncoding((e) => (e === 'base64' ? 'utf8' : 'base64'))
                          }
                          className="text-[10px] font-mono uppercase text-ink-subtle hover:text-ink cursor-pointer"
                        >
                          Encoding: {saltEncoding}
                        </button>
                      }
                    >
                      Salt
                    </FieldLabel>
                    <input
                      id="vault-salt"
                      type="text"
                      value={customSalt}
                      onChange={(e) => setCustomSalt(e.target.value)}
                      placeholder="Base64 or legacy UTF-8 salt"
                      className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink focus:border-signal focus:outline-none"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="vault-iv">IV / Nonce (Base64)</FieldLabel>
                    <input
                      id="vault-iv"
                      type="text"
                      value={iv}
                      onChange={(e) => setIv(e.target.value)}
                      placeholder={mode === 'encrypt' ? 'Auto-generated (96-bit)' : 'Required for decrypt'}
                      className="w-full rounded-md border border-line bg-rail px-3 py-1.5 font-mono text-xs text-ink focus:border-signal focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-subtle rounded-md border border-line bg-rail px-3 py-2.5 leading-relaxed">
                  Fresh 128-bit CSPRNG salt and 96-bit IV are generated on every encryption.
                  Legacy v1 JSON bundles remain decryptable automatically.
                </p>
              )}
            </div>
          )}

          {/* File result box */}
          {target === 'file' && fileResult && (
            <div className="rounded-md border border-signal/30 bg-signal-soft p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">
                    {fileResult.filename}
                  </p>
                  <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                    {fileResult.meta}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={downloadFileResult}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-signal text-signal-ink text-xs font-semibold py-2 px-3 cursor-pointer hover:brightness-110"
              >
                <Download className="w-3.5 h-3.5" />
                Download {fileResult.filename}
              </button>
            </div>
          )}
        </Panel>
      </div>

      {/* Text output panel */}
      {target === 'text' && (output || (mode === 'encrypt' && lastBundle)) && (
        <Panel className={`p-4 sm:p-5 space-y-4 ${flash ? 'cc-flash' : ''}`}>
          <div>
            <FieldLabel
              htmlFor="vault-output"
              right={<CopyButton value={output} label="Copy Output" size="xs" />}
            >
              {mode === 'encrypt' ? 'Ciphertext (Base64)' : 'Verified Plaintext'}
            </FieldLabel>
            <textarea
              id="vault-output"
              readOnly
              value={output}
              rows={4}
              className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none resize-y"
            />
          </div>

          {mode === 'encrypt' && lastBundle && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1 border-t border-line">
              <div>
                <FieldLabel
                  right={
                    <CopyButton
                      value={JSON.stringify(lastBundle, null, 2)}
                      label="Copy JSON"
                      size="xs"
                    />
                  }
                >
                  Portable Bundle (JSON)
                </FieldLabel>
                <pre className="rounded-md border border-line bg-rail p-3 font-mono text-[11px] text-ink-muted overflow-x-auto max-h-40">
                  {JSON.stringify(lastBundle, null, 2)}
                </pre>
              </div>
              <div className="flex flex-col justify-between gap-2">
                <div>
                  <FieldLabel
                    right={<CopyButton value={shareUrl} label="Copy Link" size="xs" />}
                  >
                    Zero-Knowledge Share Link
                  </FieldLabel>
                  <div className="flex items-start gap-2 rounded-md border border-line bg-rail p-3">
                    <Link2 className="w-4 h-4 text-signal shrink-0 mt-0.5" />
                    <p className="font-mono text-[11px] text-ink-muted break-all line-clamp-3">
                      {shareUrl}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-ink-subtle leading-relaxed">
                  Ciphertext lives strictly in the URL <code className="font-mono text-ink-muted">#cc=</code> fragment, which browsers never send in HTTP requests. Share the passphrase separately.
                </p>
              </div>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
