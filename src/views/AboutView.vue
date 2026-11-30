<template>
  <div class="karafa-shell karafa-shell--reading">
    <article class="karafa-surface pa-6 pa-sm-8">
      <div class="d-flex align-center justify-space-between flex-wrap mb-5" style="gap: 12px;">
        <div>
          <h1 class="text-h5 font-weight-bold mb-1" style="letter-spacing: -0.02em;">About Karafa</h1>
          <p class="text-body-2 mb-0" style="color: var(--karafa-text-secondary);">
            Version 0.1.0 · Local-first Markdown notebook
          </p>
        </div>
        <v-btn
          color="primary"
          depressed
          small
          to="/"
          class="text-none font-weight-medium"
          :style="{ color: 'var(--karafa-accent-ink)' }"
        >
          Go Home
        </v-btn>
      </div>

      <div class="karafa-prose">
        <p>
          Karafa is a simple, secure, and local-first Markdown note-taking application. All notes are stored directly inside your browser's IndexedDB with no remote servers or tracking.
        </p>

        <h2>Security &amp; Privacy</h2>
        <ul>
          <li>
            <strong>Authenticated Encryption:</strong> Encrypted notes are protected locally using PBKDF2-HMAC-SHA256 (100,000 iterations with a random salt) and AES-256-GCM via the Web Crypto API.
          </li>
          <li>
            <strong>XSS-Safe Rendering:</strong> Markdown output is sanitized with DOMPurify before rendering, and external links open safely with <code>noopener noreferrer</code>.
          </li>
          <li>
            <strong>Zero Plaintext Draft Leaks:</strong> Encrypted notes are never written to <code>localStorage</code>.
          </li>
        </ul>

        <h2>Keyboard Shortcuts</h2>
        <ul>
          <li><code>/</code> — Focus the search bar on the Notes page</li>
          <li><code>Ctrl / Cmd + S</code> — Save the current note in the editor</li>
          <li><code>Enter</code> — Submit password in the unlock dialog</li>
        </ul>
      </div>
    </article>
  </div>
</template>

<script>
export default {
  name: "AboutView",
};
</script>
