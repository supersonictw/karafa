# Karafa

A local-first, AES-256-GCM encrypted Markdown notebook stored privately in your browser's IndexedDB.

## Features

- **Local-first storage:** Notes stay on your device via IndexedDB — no accounts, no remote sync, no tracking.
- **Authenticated encryption:** Optional per-note encryption using PBKDF2-HMAC-SHA256 (100,000 iterations, random salt) and AES-256-GCM via the Web Crypto API, with backward-compatible decryption for legacy v1 notes.
- **XSS-safe Markdown:** Live split-pane Markdown editor (with mobile Write/Preview toggle) sanitized through DOMPurify.
- **Dark & Light themes:** Warm obsidian dark mode by default, with a warm-paper light mode toggle persisted locally.
- **Keyboard shortcuts:** `/` to search notes, `Ctrl/Cmd + S` to save in the editor, `Enter` to unlock encrypted notes.

## Development

```bash
npm ci
```

### Start dev server (localhost)

```bash
NODE_OPTIONS=--openssl-legacy-provider npm run serve
```

### Lint & Unit Tests

```bash
npm run lint
npm run test:unit
```

### Production Build

```bash
NODE_OPTIONS=--openssl-legacy-provider npm run build
```

## License

MIT — see [LICENSE](./LICENSE).
