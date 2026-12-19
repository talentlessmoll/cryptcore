const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

export function utf8ToBytes(str: string): Uint8Array {
  return textEncoder.encode(str);
}

export function bytesToUtf8(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const cleaned = b64.trim().replace(/\s+/g, '');
  if (!cleaned) return new Uint8Array(0);
  const padded = cleaned.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function bytesToHex(bytes: Uint8Array, uppercase = false, groupBytes = 0): string {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const cased = uppercase ? hex.toUpperCase() : hex;
  if (!groupBytes) return cased;
  const step = groupBytes * 2;
  const groups: string[] = [];
  for (let i = 0; i < cased.length; i += step) {
    groups.push(cased.slice(i, i + step));
  }
  return groups.join(' ');
}

export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.replace(/[\s:_-]+/g, '').replace(/^0x/i, '');
  if (!cleaned) return new Uint8Array(0);
  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Invalid hexadecimal string (expected pairs of 0–9, A–F).');
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBinary(bytes: Uint8Array, groupBits: 8 | 16 = 8): string {
  const raw = Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join('');
  const groups: string[] = [];
  for (let i = 0; i < raw.length; i += groupBits) {
    groups.push(raw.slice(i, i + groupBits));
  }
  return groups.join(' ');
}

export function binaryToBytes(bin: string): Uint8Array {
  const cleaned = bin.replace(/[\s_-]+/g, '');
  if (!cleaned) return new Uint8Array(0);
  if (!/^[01]+$/.test(cleaned) || cleaned.length % 8 !== 0) {
    throw new Error('Invalid binary input (expected 8-bit groups of 0 and 1).');
  }
  const out = new Uint8Array(cleaned.length / 8);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2);
  }
  return out;
}

const B32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function bytesToBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += B32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += B32_ALPHABET[(value << (5 - bits)) & 31];
  }
  while (output.length % 8 !== 0) output += '=';
  return output;
}

export function base32ToBytes(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (!cleaned) return new Uint8Array(0);
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = B32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) throw new Error(`Invalid Base32 character: "${cleaned[i]}"`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function unescapeHtml(str: string): string {
  const doc = new DOMParser().parseFromString(str, 'text/html');
  return doc.documentElement.textContent ?? '';
}

export function toUnicodeEscape(str: string): string {
  let out = '';
  for (const ch of str) {
    const cp = ch.codePointAt(0)!;
    if (cp <= 0xffff) {
      out += `\\u${cp.toString(16).padStart(4, '0')}`;
    } else {
      out += `\\u{${cp.toString(16)}}`;
    }
  }
  return out;
}

export function fromUnicodeEscape(str: string): string {
  return str.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g, (_, g1, g2) =>
    String.fromCodePoint(parseInt(g1 || g2, 16)),
  );
}

export type EncodingFormat =
  | 'base64'
  | 'base64url'
  | 'base32'
  | 'hex'
  | 'binary'
  | 'url'
  | 'html'
  | 'unicode';

export function detectEncodingFormat(raw: string): EncodingFormat | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^(?:[01]{8}[\s_-]*)+$/.test(s)) return 'binary';
  if (/\\u(?:\{[0-9a-fA-F]+\}|[0-9a-fA-F]{4})/.test(s)) return 'unicode';
  if (/&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/.test(s)) return 'html';
  if (/%[0-9a-fA-F]{2}/.test(s)) return 'url';
  const compact = s.replace(/[\s:_-]+/g, '');
  if (/^(?:0x)?[0-9a-fA-F]+$/i.test(compact) && compact.replace(/^0x/i, '').length % 2 === 0 && compact.length >= 4) {
    return 'hex';
  }
  if (/^[A-Z2-7]+=*$/.test(s.replace(/\s+/g, '')) && s.replace(/\s+/g, '').length >= 8 && s.replace(/\s+/g, '').length % 8 === 0) {
    try {
      bytesToUtf8(base32ToBytes(s));
      return 'base32';
    } catch {
      // fall through
    }
  }
  if (/^[A-Za-z0-9_-]+$/.test(s) && /[-_]/.test(s) && s.length >= 4) return 'base64url';
  if (/^[A-Za-z0-9+/]+=*$/.test(s.replace(/\s+/g, '')) && s.replace(/\s+/g, '').length % 4 === 0 && s.length >= 4) {
    return 'base64';
  }
  return null;
}

export function constantTimeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
