/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Shield, 
  Hash, 
  Type, 
  Binary, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Copy, 
  Trash2, 
  Search, 
  Menu, 
  X, 
  CheckCircle2,
  Info,
  ExternalLink,
  ClipboardPaste
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

type ToolCategory = 'encoding' | 'encryption' | 'hashing' | 'transformation';

interface Tool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: React.ReactNode;
}

// --- Constants ---

const TOOLS: Tool[] = [
  { id: 'encoder', name: 'Encoder Hub', description: 'Multi-format encoding for data representation.', category: 'encoding', icon: <Binary className="w-5 h-5" /> },
  { id: 'vault', name: 'Encryption Vault', description: 'AES-GCM: Industry-standard authenticated encryption for sensitive data.', category: 'encryption', icon: <Lock className="w-5 h-5" /> },
  { id: 'hashing', name: 'Hashing', description: 'Cryptographic fingerprints for data integrity.', category: 'hashing', icon: <Hash className="w-5 h-5" /> },
  { id: 'transformation', name: 'Text Transformation', description: 'Case conversion and text formatting tools.', category: 'transformation', icon: <Type className="w-5 h-5" /> },
];

// --- Crypto Utils ---

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

const arrayBufferToHex = (buffer: ArrayBuffer): string => {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};

const hexToArrayBuffer = (hex: string): ArrayBuffer => {
  const bytes = new Uint8Array(hex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || []);
  return bytes.buffer;
};

// --- Components ---

const Toast = ({ message, onClose }: { message: string; onClose: () => void }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 20 }}
    className="fixed bottom-8 right-8 bg-accent text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50"
  >
    <CheckCircle2 className="w-4 h-4" />
    <span className="text-sm font-medium">{message}</span>
  </motion.div>
);

export default function App() {
  const [activeTool, setActiveTool] = useState<string>('encoder');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!');
  };

  const filteredTools = TOOLS.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-text-primary overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-surface">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-accent" />
          <h1 className="text-xl font-bold tracking-tight">CryptCore</h1>
        </div>
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-white/5 rounded-lg">
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {(isSidebarOpen || window.innerWidth >= 768) && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`fixed md:relative inset-y-0 left-0 w-72 bg-surface border-r border-white/10 flex flex-col z-40 ${isSidebarOpen ? 'block' : 'hidden md:flex'}`}
          >
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-accent" />
                <h1 className="text-2xl font-bold tracking-tighter">CryptCore</h1>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  placeholder="Search tools..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-background border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>

            <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
              {filteredTools.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTool(tool.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                    activeTool === tool.id 
                      ? 'bg-accent text-white shadow-lg shadow-accent/20' 
                      : 'hover:bg-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  {tool.icon}
                  <span className="font-medium">{tool.name}</span>
                </button>
              ))}
            </nav>

            <div className="p-6 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs text-white/40 mb-2">
                <Info className="w-3 h-3" />
                <span>Local Processing Only</span>
              </div>
              <p className="text-[10px] text-white/30 leading-relaxed">
                All cryptographic operations are performed in your browser. No data ever leaves your device.
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12">
          <div className="max-w-4xl mx-auto">
            <header className="mb-8">
              <h2 className="text-3xl font-bold mb-2">
                {TOOLS.find(t => t.id === activeTool)?.name}
              </h2>
              <p className="text-white/60 italic">
                {TOOLS.find(t => t.id === activeTool)?.description}
              </p>
            </header>

            <div className="space-y-8">
              {activeTool === 'encoder' && <EncoderHub copyToClipboard={copyToClipboard} />}
              {activeTool === 'vault' && <EncryptionVault copyToClipboard={copyToClipboard} showToast={showToast} />}
              {activeTool === 'hashing' && <HashingModule copyToClipboard={copyToClipboard} />}
              {activeTool === 'transformation' && <TransformationModule copyToClipboard={copyToClipboard} />}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="p-6 border-t border-white/10 bg-surface/50 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-white/40">
              © {new Date().getFullYear()} <span className="text-accent font-semibold">CryptCore</span>. Built with precision and privacy in mind. Made by <span className="text-accent">osayuki</span>
            </p>
            <div className="flex items-center gap-4">
              <span className="px-3 py-1 bg-accent/10 border border-accent/20 text-accent text-[10px] font-bold uppercase tracking-widest rounded-full">
                Local Processing Only
              </span>
            </div>
          </div>
        </footer>
      </main>

      <AnimatePresence>
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}

// --- Tool Modules ---

function EncoderHub({ copyToClipboard }: { copyToClipboard: (t: string) => void }) {
  const [input, setInput] = useState('');
  const [groupSize, setGroupSize] = useState<8 | 16>(8);

  const results = useMemo(() => {
    if (!input) return { base64: '', hex: '', url: '', base64url: '', binary: '' };
    
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    
    // Base64
    const b64 = arrayBufferToBase64(data.buffer);
    
    // Hex
    const hexRaw = arrayBufferToHex(data.buffer);
    const hex = hexRaw.match(new RegExp(`.{1,${groupSize * 2}}`, 'g'))?.join(' ') || hexRaw;
    
    // URL
    const url = encodeURIComponent(input);
    
    // Base64URL
    const b64url = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    
    // Binary
    const binRaw = Array.from(data).map(b => b.toString(2).padStart(8, '0')).join('');
    const binary = binRaw.match(new RegExp(`.{1,${groupSize}}`, 'g'))?.join(' ') || binRaw;

    return { base64: b64, hex, url, base64url: b64url, binary };
  }, [input, groupSize]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium text-white/60">Input Text</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text to encode..."
          className="w-full h-32 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none"
        />
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm text-white/60">Grouping:</span>
        <div className="flex bg-surface rounded-lg p-1 border border-white/10">
          {[8, 16].map(size => (
            <button
              key={size}
              onClick={() => setGroupSize(size as 8 | 16)}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${groupSize === size ? 'bg-accent text-white' : 'text-white/40 hover:text-white/60'}`}
            >
              {size}-bit
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(Object.entries(results) as [string, string][]).map(([key, value]) => (
          <div key={key} className="bg-surface border border-white/10 rounded-2xl p-4 space-y-2 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-accent">{key}</span>
              <button 
                onClick={() => copyToClipboard(value)}
                className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="font-mono text-sm break-all line-clamp-3 h-12 text-white/80">
              {value || <span className="text-white/20 italic">No output</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EncryptionVault({ copyToClipboard, showToast }: { copyToClipboard: (t: string) => void, showToast: (m: string) => void }) {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [salt, setSalt] = useState('crypt-core-default-salt');
  const [iv, setIv] = useState('');
  const [iterations, setIterations] = useState(100000);
  const [output, setOutput] = useState('');
  const [bundle, setBundle] = useState('');
  const [isFlashing, setIsFlashing] = useState(false);

  const triggerFlash = () => {
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 600);
  };

  const deriveKey = async (pass: string, saltStr: string, iter: number) => {
    const encoder = new TextEncoder();
    const passKey = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(pass),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(saltStr),
        iterations: iter,
        hash: 'SHA-256'
      },
      passKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  };

  const handleEncrypt = async () => {
    if (!input || !password) return;
    try {
      const key = await deriveKey(password, salt, iterations);
      const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
      const encoder = new TextEncoder();
      const encrypted = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: ivBytes },
        key,
        encoder.encode(input)
      );

      const ciphertext = arrayBufferToBase64(encrypted);
      const ivBase64 = arrayBufferToBase64(ivBytes.buffer);
      
      setOutput(ciphertext);
      
      const bundleObj = {
        ciphertext,
        salt,
        iv: ivBase64,
        iterations
      };
      setBundle(JSON.stringify(bundleObj, null, 2));
      
      triggerFlash();
      showToast('Encryption successful!');
    } catch (e) {
      showToast('Encryption failed.');
    }
  };

  const handleDecrypt = async () => {
    if (!input || !password || !salt || !iv) {
      showToast('Missing required fields for decryption.');
      return;
    }
    try {
      const key = await deriveKey(password, salt, iterations);
      const ciphertextBytes = base64ToArrayBuffer(input);
      const ivBytes = base64ToArrayBuffer(iv);

      const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(ivBytes) },
        key,
        ciphertextBytes
      );

      const decoder = new TextDecoder();
      setOutput(decoder.decode(decrypted));
      triggerFlash();
      showToast('Decryption successful!');
    } catch (e) {
      showToast('Decryption Failed: Invalid key or data');
    }
  };

  const handleBundleInput = (val: string) => {
    try {
      const parsed = JSON.parse(val);
      if (parsed.ciphertext) setInput(parsed.ciphertext);
      if (parsed.salt) setSalt(parsed.salt);
      if (parsed.iv) setIv(parsed.iv);
      if (parsed.iterations) setIterations(parsed.iterations);
      showToast('Bundle loaded successfully!');
    } catch (e) {
      // Not a valid JSON bundle, ignore
    }
  };

  const generateRandomKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(result);
    showToast('Random key generated!');
  };

  const panic = () => {
    setInput('');
    setPassword('');
    setSalt('crypt-core-default-salt');
    setIv('');
    setIterations(100000);
    setOutput('');
    setBundle('');
    showToast('Vault wiped.');
  };

  const pasteFromClipboard = async (target: 'input' | 'bundle') => {
    try {
      const text = await navigator.clipboard.readText();
      if (target === 'input') setInput(text);
      else handleBundleInput(text);
      showToast('Pasted from clipboard!');
    } catch (e) {
      showToast('Failed to read clipboard.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Toggle */}
      <div className="flex bg-surface rounded-xl p-1 border border-white/10 w-fit">
        <button
          onClick={() => setMode('encrypt')}
          className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${mode === 'encrypt' ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'text-white/40 hover:text-white/60'}`}
        >
          <Lock className="w-4 h-4" /> Encrypt
        </button>
        <button
          onClick={() => setMode('decrypt')}
          className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${mode === 'decrypt' ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'text-white/40 hover:text-white/60'}`}
        >
          <Unlock className="w-4 h-4" /> Decrypt
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {mode === 'decrypt' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white/60">Import Bundle (JSON)</label>
                <button onClick={() => pasteFromClipboard('bundle')} className="text-xs text-accent hover:underline flex items-center gap-1">
                  <ClipboardPaste className="w-3 h-3" /> Paste Bundle
                </button>
              </div>
              <textarea
                onChange={(e) => handleBundleInput(e.target.value)}
                className="w-full h-24 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none font-mono text-xs"
                placeholder="Paste the combined bundle JSON here to auto-fill fields..."
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-white/60">
                {mode === 'encrypt' ? 'Plaintext Input' : 'Ciphertext (Base64)'}
              </label>
              <button onClick={() => pasteFromClipboard('input')} className="text-xs text-accent hover:underline flex items-center gap-1">
                <ClipboardPaste className="w-3 h-3" /> Paste
              </button>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full h-40 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none font-mono text-sm"
              placeholder={mode === 'encrypt' ? "Enter data to encrypt..." : "Enter ciphertext to decrypt..."}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-white/60">Passphrase</label>
              <button onClick={generateRandomKey} className="text-xs text-accent hover:underline flex items-center gap-1">
                <RefreshCw className="w-3 h-3" /> Random
              </button>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-accent transition-all"
              placeholder="Enter secret key..."
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/60">Salt</label>
              <input
                type="text"
                value={salt}
                onChange={(e) => setSalt(e.target.value)}
                className="w-full bg-surface border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-accent transition-all text-xs"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/60">IV (Base64)</label>
              <input
                type="text"
                value={iv}
                onChange={(e) => setIv(e.target.value)}
                className="w-full bg-surface border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-accent transition-all text-xs"
                placeholder={mode === 'encrypt' ? "Auto-generated" : "Required for decryption"}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60">PBKDF2 Iterations</label>
            <input
              type="number"
              value={iterations}
              onChange={(e) => setIterations(parseInt(e.target.value) || 0)}
              className="w-full bg-surface border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-accent transition-all text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60">Output</label>
            <div className={`relative group ${isFlashing ? 'flash-violet' : ''}`}>
              <textarea
                readOnly
                value={output}
                className="w-full h-40 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none font-mono text-sm resize-none"
                placeholder="Result will appear here..."
              />
              {output && (
                <button 
                  onClick={() => copyToClipboard(output)}
                  className="absolute top-4 right-4 p-2 bg-background/50 backdrop-blur-md hover:bg-accent rounded-lg text-white transition-all opacity-0 group-hover:opacity-100"
                >
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {mode === 'encrypt' && bundle && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-white/60">Combined Bundle (JSON)</label>
            <button onClick={() => copyToClipboard(bundle)} className="text-xs text-accent hover:underline flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy Bundle
            </button>
          </div>
          <pre className="w-full bg-surface border border-white/10 rounded-2xl p-4 font-mono text-[10px] text-white/80 overflow-x-auto">
            {bundle}
          </pre>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 pt-4">
        {mode === 'encrypt' ? (
          <button
            onClick={handleEncrypt}
            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-accent text-white font-bold py-3 rounded-xl shadow-lg shadow-accent/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Lock className="w-4 h-4" /> Run Encryption
          </button>
        ) : (
          <button
            onClick={handleDecrypt}
            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-accent text-white font-bold py-3 rounded-xl shadow-lg shadow-accent/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Unlock className="w-4 h-4" /> Run Decryption
          </button>
        )}
        <button
          onClick={panic}
          className="px-6 flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/20 text-red-500 font-bold py-3 rounded-xl hover:bg-red-500 hover:text-white transition-all"
        >
          <Trash2 className="w-4 h-4" /> Panic
        </button>
      </div>
    </div>
  );
}


function HashingModule({ copyToClipboard }: { copyToClipboard: (t: string) => void }) {
  const [input, setInput] = useState('');
  const [salt, setSalt] = useState('');
  const [results, setResults] = useState({ sha256: '', sha512: '' });

  const computeHashes = useCallback(async () => {
    if (!input) {
      setResults({ sha256: '', sha512: '' });
      return;
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(input + salt);

    const hash256 = await window.crypto.subtle.digest('SHA-256', data);
    const hash512 = await window.crypto.subtle.digest('SHA-512', data);

    setResults({
      sha256: arrayBufferToHex(hash256),
      sha512: arrayBufferToHex(hash512)
    });
  }, [input, salt]);

  useEffect(() => {
    computeHashes();
  }, [computeHashes]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-white/60">Input Data</label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full h-32 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none"
            placeholder="Data to hash..."
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-white/60">Optional Salt</label>
          <textarea
            value={salt}
            onChange={(e) => setSalt(e.target.value)}
            className="w-full h-32 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none"
            placeholder="Append salt to input..."
          />
        </div>
      </div>

      <div className="space-y-4">
        {(Object.entries(results) as [string, string][]).map(([algo, hash]) => (
          <div key={algo} className="bg-surface border border-white/10 rounded-2xl p-6 space-y-3 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-accent">{algo}</span>
              <button 
                onClick={() => copyToClipboard(hash)}
                className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="font-mono text-sm break-all text-white/80">
              {hash || <span className="text-white/20 italic">Awaiting input...</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TransformationModule({ copyToClipboard }: { copyToClipboard: (t: string) => void }) {
  const [input, setInput] = useState('');

  const transforms = {
    'UPPERCASE': (s: string) => s.toUpperCase(),
    'lowercase': (s: string) => s.toLowerCase(),
    'snake_case': (s: string) => s.replace(/\s+/g, '_').toLowerCase(),
    'PascalCase': (s: string) => s.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(''),
    'camelCase': (s: string) => {
      const pascal = s.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      return pascal.charAt(0).toLowerCase() + pascal.slice(1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium text-white/60">Input Text</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full h-32 bg-surface border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent transition-all resize-none"
          placeholder="Text to transform..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(Object.entries(transforms) as [string, (s: string) => string][]).map(([name, fn]) => {
          const result = input ? fn(input) : '';
          return (
            <div key={name} className="bg-surface border border-white/10 rounded-2xl p-4 space-y-2 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-accent">{name}</span>
                <button 
                  onClick={() => copyToClipboard(result)}
                  className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <div className="text-sm break-all line-clamp-2 h-10 text-white/80">
                {result || <span className="text-white/20 italic">No output</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
