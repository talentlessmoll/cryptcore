# CryptCore v2

Local-first cryptographic workbench hosted at `https://cryptcore.hexaro.name.ng`.
All encryption, hashing, encoding, compression, and key generation runs strictly inside the browser via the Web Crypto API — zero uploads, zero telemetry.

## Modules
1. **Encryption Vault** — AES-256-GCM + PBKDF2-SHA256 for text, zero-knowledge `#cc=` share links, and `.cryptcore` file containers (with backwards compatibility for v1 JSON bundles).
2. **Encoder Hub** — Live two-way encoding and auto-detected decoding for Base64, Base64URL, Base32, Hex, Binary, URL, HTML Entities, and Unicode escapes.
3. **Hashing & Checksums** — Text & file digests (SHA-256/512/384, HMAC-SHA256/512, legacy SHA-1/MD5/CRC32) with constant-time verification.
4. **Recipe Pipeline** — Chainable transformation workbench with step-by-step inspection, gzip compression, presets, and local recipe saving.
5. **Key & Entropy Lab** — CSPRNG API keys, Diceware passphrases, UUID v4, fresh salt/IV pairs, and live entropy analysis.
6. **Text Transform** — Case conversion, identifier formatting, line deduplication/sorting, and live byte counters.

## Development
```bash
npm install
npm run dev
npm run lint
npm run build
```

Legacy v1 is preserved on git branch `backup/legacy-v1` and tag `legacy-v1-2026-12-19`.
