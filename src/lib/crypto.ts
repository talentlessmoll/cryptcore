import {
  base64ToBytes,
  bytesToBase64,
  bytesToBase64Url,
  bytesToHex,
  toArrayBuffer,
  utf8ToBytes,
  bytesToUtf8,
} from './bytes';

export interface VaultBundle {
  v?: number;
  alg?: string;
  kdf?: string;
  ciphertext: string;
  salt: string;
  saltEncoding?: 'utf8' | 'base64';
  iv: string;
  iterations: number;
}

export const OWASP_PRESETS = [
  { id: 'fast', label: '100k · Legacy', value: 100_000 },
  { id: 'standard', label: '310k · Strong', value: 310_000 },
  { id: 'owasp', label: '600k · OWASP', value: 600_000 },
] as const;

export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

export function randomInt(max: number): number {
  if (max <= 0) throw new Error('max must be positive');
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let val: number;
  do {
    crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return val % max;
}

export function generateSecret(
  length: number,
  options: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean },
): string {
  let alphabet = '';
  if (options.upper) alphabet += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (options.lower) alphabet += 'abcdefghijklmnopqrstuvwxyz';
  if (options.digits) alphabet += '0123456789';
  if (options.symbols) alphabet += '!@#$%^&*()-_=+[]{}';
  if (!alphabet) alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[randomInt(alphabet.length)];
  }
  return result;
}

const WORDLIST = [
  'amber', 'anchor', 'anvil', 'apollo', 'arctic', 'aspen', 'atlas', 'aurora',
  'badge', 'basalt', 'beacon', 'binary', 'birch', 'blade', 'boulder', 'bravo',
  'breeze', 'bridge', 'bronze', 'canyon', 'carbon', 'cascade', 'cedar', 'cinder',
  'cipher', 'citadel', 'cobalt', 'comet', 'compass', 'copper', 'coral', 'cortex',
  'cosmic', 'crater', 'crest', 'crimson', 'crystal', 'current', 'delta', 'desert',
  'diode', 'drift', 'dynamo', 'echo', 'ember', 'enclave', 'epoch', 'falcon',
  'fathom', 'ferret', 'field', 'fjord', 'flint', 'flux', 'forge', 'fossil',
  'frame', 'frost', 'fusion', 'galaxy', 'garnet', 'gauge', 'geyser', 'glacier',
  'glyph', 'granite', 'graph', 'gravel', 'griffin', 'harbor', 'haven', 'helix',
  'hollow', 'horizon', 'hybrid', 'ignite', 'index', 'indigo', 'iron', 'island',
  'ivory', 'jacket', 'jasper', 'joule', 'juniper', 'karma', 'keel', 'kernel',
  'kettle', 'krypton', 'ladder', 'lagoon', 'lantern', 'laser', 'lattice', 'laurel',
  'ledger', 'legacy', 'lichen', 'lumen', 'magnet', 'mantle', 'maple', 'marble',
  'matrix', 'meadow', 'mercury', 'mesa', 'meteor', 'mirror', 'module', 'monarch',
  'monolith', 'mosaic', 'nebula', 'nectar', 'nickel', 'nimbus', 'nomad', 'nova',
  'nylon', 'oasis', 'obsidian', 'octave', 'omega', 'onyx', 'orbit', 'orchid',
  'origin', 'osprey', 'oxide', 'packet', 'parsec', 'pascal', 'pebble', 'pencil',
  'pepper', 'photon', 'pioneer', 'pixel', 'planet', 'plasma', 'plinth', 'polar',
  'portal', 'prism', 'pulse', 'pulsar', 'pyrite', 'quartz', 'quasar', 'quiver',
  'radar', 'radius', 'raster', 'raven', 'reactor', 'relay', 'relic', 'ridge',
  'ripple', 'rocket', 'rooster', 'router', 'ruby', 'saffron', 'saturn', 'scalar',
  'sector', 'sensor', 'shadow', 'shield', 'signal', 'silicon', 'silver', 'slate',
  'socket', 'solar', 'sonar', 'spark', 'sphere', 'spiral', 'spruce', 'static',
  'stealth', 'stellar', 'stratum', 'summit', 'switch', 'symbol', 'syntax', 'talon',
  'tarmac', 'temple', 'tensor', 'thistle', 'timber', 'titan', 'token', 'topaz',
  'torch', 'torque', 'tracer', 'transit', 'trench', 'tundra', 'turbine', 'umbra',
  'vector', 'velvet', 'vertex', 'vessel', 'violet', 'visor', 'vortex', 'walnut',
  'warden', 'window', 'winter', 'wrench', 'xenon', 'zenith', 'zephyr', 'zircon',
];

export function generatePassphrase(words = 5, separator = '-', addNumber = true): string {
  const chosen: string[] = [];
  for (let i = 0; i < words; i++) {
    chosen.push(WORDLIST[randomInt(WORDLIST.length)]);
  }
  if (addNumber) {
    chosen.push(String(randomInt(900) + 100));
  }
  return chosen.join(separator);
}

export interface EntropyReport {
  bits: number;
  poolSize: number;
  label: 'Empty' | 'Critical' | 'Weak' | 'Moderate' | 'Strong' | 'Fortress';
  tone: 'neutral' | 'danger' | 'caution' | 'signal';
  crackTime: string;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  length: number;
}

export function analyzeEntropy(password: string): EntropyReport {
  if (!password) {
    return {
      bits: 0,
      poolSize: 0,
      label: 'Empty',
      tone: 'neutral',
      crackTime: '—',
      hasUpper: false,
      hasLower: false,
      hasDigit: false,
      hasSymbol: false,
      length: 0,
    };
  }
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigit) poolSize += 10;
  if (hasSymbol) poolSize += 33;
  if (poolSize === 0) poolSize = 26;

  // Reward unique characters slightly less than pure theoretical max if heavily repeated
  const uniqueRatio = Math.min(1, new Set(password).size / Math.max(1, password.length * 0.75));
  const bits = Math.round(password.length * Math.log2(poolSize) * (0.45 + 0.55 * uniqueRatio));

  // Rough offline GPU estimate at 10^10 guesses/sec
  const seconds = Math.pow(2, Math.max(0, bits - 1)) / 1e10;
  const crackTime = formatDuration(seconds);

  let label: EntropyReport['label'] = 'Critical';
  let tone: EntropyReport['tone'] = 'danger';
  if (bits >= 100) {
    label = 'Fortress';
    tone = 'signal';
  } else if (bits >= 72) {
    label = 'Strong';
    tone = 'signal';
  } else if (bits >= 50) {
    label = 'Moderate';
    tone = 'caution';
  } else if (bits >= 32) {
    label = 'Weak';
    tone = 'caution';
  }

  return {
    bits,
    poolSize,
    label,
    tone,
    crackTime,
    hasUpper,
    hasLower,
    hasDigit,
    hasSymbol,
    length: password.length,
  };
}

function formatDuration(sec: number): string {
  if (sec < 1) return 'Instant';
  if (sec < 60) return `${Math.round(sec)}s`;
  const min = sec / 60;
  if (min < 60) return `${Math.round(min)}m`;
  const hr = min / 60;
  if (hr < 24) return `${Math.round(hr)}h`;
  const day = hr / 24;
  if (day < 365) return `${Math.round(day)}d`;
  const yr = day / 365.25;
  if (yr < 1e3) return `${Math.round(yr)} yrs`;
  if (yr < 1e6) return `${(yr / 1e3).toFixed(1)}k yrs`;
  if (yr < 1e9) return `${(yr / 1e6).toFixed(1)}M yrs`;
  if (yr < 1e12) return `${(yr / 1e9).toFixed(1)}B yrs`;
  return 'Centuries+';
}

export async function deriveAesKey(
  passphrase: string,
  saltBytes: Uint8Array,
  iterations: number,
  usages: KeyUsage[] = ['encrypt', 'decrypt'],
): Promise<CryptoKey> {
  if (iterations < 1000) throw new Error('PBKDF2 iterations must be at least 1,000.');
  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(utf8ToBytes(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  );
}

export async function encryptText(
  plaintext: string,
  passphrase: string,
  options: { iterations: number; saltOverride?: string },
): Promise<VaultBundle> {
  const useCustomSalt = options.saltOverride !== undefined && options.saltOverride.length > 0;
  const saltBytes = useCustomSalt ? utf8ToBytes(options.saltOverride!) : randomBytes(16);
  const ivBytes = randomBytes(12);
  const key = await deriveAesKey(passphrase, saltBytes, options.iterations, ['encrypt']);
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(ivBytes) },
    key,
    toArrayBuffer(utf8ToBytes(plaintext)),
  );
  return {
    v: 2,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    ciphertext: bytesToBase64(new Uint8Array(cipher)),
    salt: useCustomSalt ? options.saltOverride! : bytesToBase64(saltBytes),
    saltEncoding: useCustomSalt ? 'utf8' : 'base64',
    iv: bytesToBase64(ivBytes),
    iterations: options.iterations,
  };
}

export async function decryptText(bundle: VaultBundle, passphrase: string): Promise<string> {
  const saltBytes =
    bundle.saltEncoding === 'base64' ? base64ToBytes(bundle.salt) : utf8ToBytes(bundle.salt);
  const ivBytes = base64ToBytes(bundle.iv);
  const cipherBytes = base64ToBytes(bundle.ciphertext);
  const key = await deriveAesKey(passphrase, saltBytes, bundle.iterations, ['decrypt']);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(ivBytes) },
    key,
    toArrayBuffer(cipherBytes),
  );
  return bytesToUtf8(new Uint8Array(plain));
}

export function encodeBundleFragment(bundle: VaultBundle): string {
  const json = JSON.stringify(bundle);
  return bytesToBase64Url(utf8ToBytes(json));
}

export function decodeBundleFragment(fragment: string): VaultBundle | null {
  try {
    const json = bytesToUtf8(base64ToBytes(fragment));
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed.ciphertext === 'string' && typeof parsed.iv === 'string' && typeof parsed.salt === 'string') {
      return {
        v: parsed.v,
        alg: parsed.alg,
        kdf: parsed.kdf,
        ciphertext: parsed.ciphertext,
        salt: parsed.salt,
        saltEncoding: parsed.saltEncoding ?? 'utf8',
        iv: parsed.iv,
        iterations: Number(parsed.iterations) || 100_000,
      };
    }
    return null;
  } catch {
    return null;
  }
}

const FILE_MAGIC = new Uint8Array([0x43, 0x43, 0x56, 0x32]); // "CCV2"

export async function encryptFile(
  file: File,
  passphrase: string,
  iterations: number,
): Promise<{ blob: Blob; filename: string }> {
  const raw = new Uint8Array(await file.arrayBuffer());
  const saltBytes = randomBytes(16);
  const ivBytes = randomBytes(12);
  const key = await deriveAesKey(passphrase, saltBytes, iterations, ['encrypt']);
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toArrayBuffer(ivBytes) }, key, toArrayBuffer(raw)),
  );
  const headerJson = JSON.stringify({
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    salt: bytesToBase64(saltBytes),
    iv: bytesToBase64(ivBytes),
    iterations,
  });
  const headerBytes = utf8ToBytes(headerJson);
  const headerLen = new Uint8Array(4);
  new DataView(headerLen.buffer).setUint32(0, headerBytes.length, false);
  const blob = new Blob([FILE_MAGIC, headerLen, toArrayBuffer(headerBytes), toArrayBuffer(encrypted)], {
    type: 'application/octet-stream',
  });
  return { blob, filename: `${file.name}.cryptcore` };
}

export async function decryptFile(
  file: File,
  passphrase: string,
): Promise<{ blob: Blob; filename: string; originalSize: number }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.length < 8) throw new Error('File is too small to be a CryptCore container.');
  for (let i = 0; i < 4; i++) {
    if (buf[i] !== FILE_MAGIC[i]) throw new Error('Invalid CryptCore container header (expected CCV2).');
  }
  const headerLen = new DataView(buf.buffer, buf.byteOffset + 4, 4).getUint32(0, false);
  if (8 + headerLen > buf.length) throw new Error('Corrupted container header.');
  const header = JSON.parse(bytesToUtf8(buf.subarray(8, 8 + headerLen)));
  const payload = buf.subarray(8 + headerLen);
  const saltBytes = base64ToBytes(header.salt);
  const ivBytes = base64ToBytes(header.iv);
  const key = await deriveAesKey(passphrase, saltBytes, Number(header.iterations) || 310_000, ['decrypt']);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(ivBytes) },
    key,
    toArrayBuffer(payload),
  );
  return {
    blob: new Blob([plain], { type: header.type || 'application/octet-stream' }),
    filename: header.name || file.name.replace(/\.cryptcore$/i, '') || 'decrypted.bin',
    originalSize: header.size ?? plain.byteLength,
  };
}

export type HashAlgorithm = 'SHA-256' | 'SHA-512' | 'SHA-384' | 'SHA-1' | 'MD5' | 'CRC32';

export async function computeDigest(
  data: Uint8Array,
  alg: HashAlgorithm,
): Promise<Uint8Array> {
  if (alg === 'CRC32') {
    const num = crc32(data);
    return new Uint8Array([(num >>> 24) & 0xff, (num >>> 16) & 0xff, (num >>> 8) & 0xff, num & 0xff]);
  }
  if (alg === 'MD5') {
    return md5Bytes(data);
  }
  const digest = await crypto.subtle.digest(alg, toArrayBuffer(data));
  return new Uint8Array(digest);
}

export async function computeHmac(
  data: Uint8Array,
  secret: string,
  alg: 'SHA-256' | 'SHA-512',
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(utf8ToBytes(secret)),
    { name: 'HMAC', hash: alg },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, toArrayBuffer(data));
  return new Uint8Array(sig);
}

export function formatDigest(bytes: Uint8Array, format: 'hex' | 'HEX' | 'base64'): string {
  if (format === 'base64') return bytesToBase64(bytes);
  return bytesToHex(bytes, format === 'HEX');
}

// IEEE 802.3 CRC32
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[i] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Pure TypeScript RFC 1321 MD5 (for legacy checksum verification only)
function md5Bytes(input: Uint8Array): Uint8Array {
  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  const origBitLen = input.length * 8;
  const padLen = ((56 - ((input.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(input.length + 1 + padLen + 8);
  padded.set(input);
  padded[input.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, origBitLen >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(origBitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const M = new Uint32Array(16);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(offset + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F = 0, g = 0;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(0, a0, true);
  outDv.setUint32(4, b0, true);
  outDv.setUint32(8, c0, true);
  outDv.setUint32(12, d0, true);
  return out;
}

export async function gzipToBase64(text: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') {
    throw new Error('CompressionStream API is not supported in this browser.');
  }
  const stream = new Blob([toArrayBuffer(utf8ToBytes(text))])
    .stream()
    .pipeThrough(new CompressionStream('gzip'));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToBase64(buf);
}

export async function gunzipFromBase64(b64: string): Promise<string> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream API is not supported in this browser.');
  }
  const stream = new Blob([toArrayBuffer(base64ToBytes(b64))])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToUtf8(buf);
}
