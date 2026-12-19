import {
  base32ToBytes,
  base64ToBytes,
  binaryToBytes,
  bytesToBase32,
  bytesToBase64,
  bytesToBase64Url,
  bytesToBinary,
  bytesToHex,
  bytesToUtf8,
  escapeHtml,
  fromUnicodeEscape,
  hexToBytes,
  toUnicodeEscape,
  unescapeHtml,
  utf8ToBytes,
} from './bytes';
import { computeDigest, formatDigest, gunzipFromBase64, gzipToBase64 } from './crypto';

export function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

export interface TextTransformItem {
  id: string;
  label: string;
  group: 'case' | 'format' | 'lines';
  fn: (s: string) => string;
}

export const TEXT_TRANSFORMS: TextTransformItem[] = [
  { id: 'upper', label: 'UPPERCASE', group: 'case', fn: (s) => s.toUpperCase() },
  { id: 'lower', label: 'lowercase', group: 'case', fn: (s) => s.toLowerCase() },
  {
    id: 'title',
    label: 'Title Case',
    group: 'case',
    fn: (s) => s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
  },
  {
    id: 'sentence',
    label: 'Sentence case',
    group: 'case',
    fn: (s) =>
      s
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase()),
  },
  {
    id: 'snake',
    label: 'snake_case',
    group: 'format',
    fn: (s) => splitWords(s).map((w) => w.toLowerCase()).join('_'),
  },
  {
    id: 'constant',
    label: 'CONSTANT_CASE',
    group: 'format',
    fn: (s) => splitWords(s).map((w) => w.toUpperCase()).join('_'),
  },
  {
    id: 'kebab',
    label: 'kebab-case',
    group: 'format',
    fn: (s) => splitWords(s).map((w) => w.toLowerCase()).join('-'),
  },
  {
    id: 'camel',
    label: 'camelCase',
    group: 'format',
    fn: (s) =>
      splitWords(s)
        .map((w, i) =>
          i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        )
        .join(''),
  },
  {
    id: 'pascal',
    label: 'PascalCase',
    group: 'format',
    fn: (s) =>
      splitWords(s)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(''),
  },
  {
    id: 'slug',
    label: 'url-slug',
    group: 'format',
    fn: (s) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
  },
  {
    id: 'reverse',
    label: 'Reverse',
    group: 'lines',
    fn: (s) => Array.from(s).reverse().join(''),
  },
  {
    id: 'dedup',
    label: 'Deduplicate lines',
    group: 'lines',
    fn: (s) => Array.from(new Set(s.split(/\r?\n/))).join('\n'),
  },
  {
    id: 'sort',
    label: 'Sort lines A→Z',
    group: 'lines',
    fn: (s) => s.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n'),
  },
  {
    id: 'compact',
    label: 'Trim & collapse spaces',
    group: 'lines',
    fn: (s) => s.split(/\r?\n/).map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n'),
  },
];

// --- Recipe Pipeline Engine ---

export type PipelineOpId =
  | 'b64_enc'
  | 'b64_dec'
  | 'b64url_enc'
  | 'b32_enc'
  | 'b32_dec'
  | 'hex_enc'
  | 'hex_dec'
  | 'bin_enc'
  | 'bin_dec'
  | 'url_enc'
  | 'url_dec'
  | 'html_enc'
  | 'html_dec'
  | 'unicode_enc'
  | 'unicode_dec'
  | 'rot13'
  | 'reverse'
  | 'upper'
  | 'lower'
  | 'trim'
  | 'json_pretty'
  | 'sha256'
  | 'sha512'
  | 'md5'
  | 'crc32'
  | 'gzip_b64'
  | 'gunzip_b64';

export interface PipelineOpDef {
  id: PipelineOpId;
  label: string;
  category: 'Encode' | 'Decode' | 'Hash' | 'Compress' | 'Transform';
  run: (input: string) => Promise<string> | string;
}

const rot13 = (s: string) =>
  s.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });

export const PIPELINE_OPS: PipelineOpDef[] = [
  { id: 'b64_enc', label: 'Base64 Encode', category: 'Encode', run: (s) => bytesToBase64(utf8ToBytes(s)) },
  { id: 'b64_dec', label: 'Base64 Decode', category: 'Decode', run: (s) => bytesToUtf8(base64ToBytes(s)) },
  { id: 'b64url_enc', label: 'Base64URL Encode', category: 'Encode', run: (s) => bytesToBase64Url(utf8ToBytes(s)) },
  { id: 'b32_enc', label: 'Base32 Encode', category: 'Encode', run: (s) => bytesToBase32(utf8ToBytes(s)) },
  { id: 'b32_dec', label: 'Base32 Decode', category: 'Decode', run: (s) => bytesToUtf8(base32ToBytes(s)) },
  { id: 'hex_enc', label: 'Hex Encode', category: 'Encode', run: (s) => bytesToHex(utf8ToBytes(s)) },
  { id: 'hex_dec', label: 'Hex Decode', category: 'Decode', run: (s) => bytesToUtf8(hexToBytes(s)) },
  { id: 'bin_enc', label: 'Binary Encode', category: 'Encode', run: (s) => bytesToBinary(utf8ToBytes(s)) },
  { id: 'bin_dec', label: 'Binary Decode', category: 'Decode', run: (s) => bytesToUtf8(binaryToBytes(s)) },
  { id: 'url_enc', label: 'URL Encode', category: 'Encode', run: (s) => encodeURIComponent(s) },
  { id: 'url_dec', label: 'URL Decode', category: 'Decode', run: (s) => decodeURIComponent(s) },
  { id: 'html_enc', label: 'HTML Escape', category: 'Encode', run: escapeHtml },
  { id: 'html_dec', label: 'HTML Unescape', category: 'Decode', run: unescapeHtml },
  { id: 'unicode_enc', label: 'Unicode Escape', category: 'Encode', run: toUnicodeEscape },
  { id: 'unicode_dec', label: 'Unicode Unescape', category: 'Decode', run: fromUnicodeEscape },
  { id: 'gzip_b64', label: 'Gzip → Base64', category: 'Compress', run: gzipToBase64 },
  { id: 'gunzip_b64', label: 'Base64 → Gunzip', category: 'Compress', run: gunzipFromBase64 },
  { id: 'sha256', label: 'SHA-256 Digest', category: 'Hash', run: async (s) => formatDigest(await computeDigest(utf8ToBytes(s), 'SHA-256'), 'hex') },
  { id: 'sha512', label: 'SHA-512 Digest', category: 'Hash', run: async (s) => formatDigest(await computeDigest(utf8ToBytes(s), 'SHA-512'), 'hex') },
  { id: 'md5', label: 'MD5 Digest (Legacy)', category: 'Hash', run: async (s) => formatDigest(await computeDigest(utf8ToBytes(s), 'MD5'), 'hex') },
  { id: 'crc32', label: 'CRC32 Checksum', category: 'Hash', run: async (s) => formatDigest(await computeDigest(utf8ToBytes(s), 'CRC32'), 'hex') },
  { id: 'rot13', label: 'ROT13', category: 'Transform', run: rot13 },
  { id: 'reverse', label: 'Reverse String', category: 'Transform', run: (s) => Array.from(s).reverse().join('') },
  { id: 'upper', label: 'UPPERCASE', category: 'Transform', run: (s) => s.toUpperCase() },
  { id: 'lower', label: 'lowercase', category: 'Transform', run: (s) => s.toLowerCase() },
  { id: 'trim', label: 'Trim Whitespace', category: 'Transform', run: (s) => s.trim() },
  { id: 'json_pretty', label: 'JSON Pretty Print', category: 'Transform', run: (s) => JSON.stringify(JSON.parse(s), null, 2) },
];

export interface PipelinePreset {
  id: string;
  label: string;
  description: string;
  ops: PipelineOpId[];
  sampleInput: string;
}

export const PIPELINE_PRESETS: PipelinePreset[] = [
  {
    id: 'fingerprint',
    label: 'Token Fingerprint',
    description: 'Trim → SHA-256 → UPPERCASE',
    ops: ['trim', 'sha256', 'upper'],
    sampleInput: '  hexaro-secret-api-token  ',
  },
  {
    id: 'b64-json',
    label: 'Decode Base64 JSON',
    description: 'Base64 Decode → Pretty JSON',
    ops: ['b64_dec', 'json_pretty'],
    sampleInput: 'eyJhcHAiOiJDcnlwdENvcmUiLCJ2IjoxLCJsb2NhbCI6dHJ1ZX0=',
  },
  {
    id: 'compress',
    label: 'Compact Share String',
    description: 'Gzip → Base64 → URL Encode',
    ops: ['gzip_b64', 'url_enc'],
    sampleInput: 'Hello from CryptCore! Repeated repeated repeated text compresses neatly.',
  },
  {
    id: 'double-hex',
    label: 'Layered Obfuscation',
    description: 'ROT13 → Base64 → Hex',
    ops: ['rot13', 'b64_enc', 'hex_enc'],
    sampleInput: 'Meet at 22:00 UTC',
  },
];
