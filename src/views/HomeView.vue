<template>
  <div class="karafa-shell">
    <div class="d-flex flex-wrap align-center justify-space-between mb-5" style="gap: 12px;">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1" style="letter-spacing: -0.02em;">
          Notes
          <span
            v-if="!loading"
            class="text-body-2 font-weight-medium ml-2 karafa-tabular"
            style="color: var(--karafa-text-muted);"
          >
            {{ filteredNotes.length }}{{ hasActiveFilter ? ` / ${notes.length}` : "" }}
          </span>
        </h1>
        <p class="text-body-2 mb-0" style="color: var(--karafa-text-secondary);">
          Stored locally in your browser. Zero cloud sync, optional AES-256-GCM encryption.
        </p>
      </div>
    </div>

    <div class="d-flex flex-wrap align-center mb-4" style="gap: 12px;">
      <v-text-field
        ref="searchInput"
        v-model="search"
        prepend-inner-icon="mdi-magnify"
        label="Search notes"
        placeholder="Search by title or content (press /)"
        outlined
        dense
        clearable
        hide-details
        aria-label="Search notes"
        class="flex-grow-1"
        style="min-width: 220px;"
      ></v-text-field>

      <v-btn-toggle
        v-model="filterMode"
        mandatory
        dense
        borderless
        class="karafa-surface pa-1"
        aria-label="Filter notes by encryption status"
      >
        <v-btn value="all" small text class="text-none">All</v-btn>
        <v-btn value="plain" small text class="text-none">Plain</v-btn>
        <v-btn value="encrypted" small text class="text-none">
          <v-icon left x-small>mdi-lock-outline</v-icon>
          Encrypted
        </v-btn>
      </v-btn-toggle>
    </div>

    <!-- Error state -->
    <div v-if="loadError" class="karafa-surface pa-6 text-center" role="alert">
      <v-icon color="error" large class="mb-2">mdi-alert-circle-outline</v-icon>
      <div class="text-subtitle-1 font-weight-medium mb-1">Unable to load notes</div>
      <p class="text-body-2 mb-4" style="color: var(--karafa-text-secondary);">
        {{ loadError }}
      </p>
      <v-btn outlined small color="primary" class="text-none" @click="loadNotes">
        Try Again
      </v-btn>
    </div>

    <!-- Loading skeleton -->
    <div v-else-if="loading" class="karafa-surface pa-4" aria-busy="true" aria-label="Loading notes">
      <v-skeleton-loader type="list-item-two-line, divider, list-item-two-line, divider, list-item-two-line"></v-skeleton-loader>
    </div>

    <!-- Empty state: no notes yet -->
    <div v-else-if="notes.length === 0" class="karafa-surface pa-10 text-center">
      <v-icon size="40" color="primary" class="mb-3">mdi-notebook-outline</v-icon>
      <h2 class="text-h6 font-weight-semibold mb-2">Your notebook is empty</h2>
      <p class="text-body-2 mx-auto mb-5" style="max-width: 42ch; color: var(--karafa-text-secondary);">
        Create your first Markdown note. Everything stays private on this device, and sensitive notes can be locked with a password.
      </p>
      <v-btn
        color="primary"
        depressed
        to="/editor"
        class="text-none font-weight-medium"
        :style="{ color: 'var(--karafa-accent-ink)' }"
      >
        <v-icon left small>mdi-plus</v-icon>
        Create First Note
      </v-btn>
    </div>

    <!-- Empty state: search/filter yielded no results -->
    <div v-else-if="filteredNotes.length === 0" class="karafa-surface pa-8 text-center">
      <v-icon size="34" class="mb-2" style="color: var(--karafa-text-muted);">mdi-magnify-close</v-icon>
      <h2 class="text-subtitle-1 font-weight-semibold mb-1">No matching notes</h2>
      <p class="text-body-2 mb-4" style="color: var(--karafa-text-secondary);">
        No notes match your current search or filter. Encrypted note bodies are not indexed for privacy.
      </p>
      <v-btn outlined small color="primary" class="text-none" @click="resetFilters">
        Clear Filters
      </v-btn>
    </div>

    <!-- Notes list -->
    <div v-else class="karafa-surface overflow-hidden" role="list">
      <router-link
        v-for="note in filteredNotes"
        :key="note.uuid"
        :to="`/viewer/${note.uuid}`"
        class="karafa-note-row"
        role="listitem"
      >
        <div class="karafa-note-main">
          <div class="karafa-note-title">
            {{ note.title || "Untitled" }}
          </div>
          <div class="karafa-note-excerpt">
            <template v-if="note.encrypted">
              Encrypted content — password required to view
            </template>
            <template v-else>
              {{ noteExcerpt(note) || "Empty note" }}
            </template>
          </div>
        </div>
        <div class="karafa-note-meta karafa-tabular">
          <span v-if="note.encrypted" class="karafa-lock-pill">
            <v-icon x-small color="primary">mdi-lock-outline</v-icon>
            Encrypted
          </span>
          <span>{{ formatDate(note.updated_at) }}</span>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script>
import { extractExcerpt } from "@/utils/markdown";

export default {
  name: "HomeView",
  data: () => ({
    notes: [],
    search: "",
    filterMode: "all",
    loading: true,
    loadError: "",
  }),
  computed: {
    hasActiveFilter() {
      return Boolean((this.search && this.search.trim()) || this.filterMode !== "all");
    },
    filteredNotes() {
      const query = (this.search || "").trim().toLowerCase();

      return this.notes.filter((note) => {
        if (this.filterMode === "encrypted" && !note.encrypted) return false;
        if (this.filterMode === "plain" && note.encrypted) return false;

        if (!query) return true;

        const titleMatch = Boolean(note.title && note.title.toLowerCase().includes(query));
        // Never search raw ciphertext of encrypted notes
        const contentMatch = Boolean(
          !note.encrypted && note.content && note.content.toLowerCase().includes(query)
        );
        return titleMatch || contentMatch;
      });
    },
  },
  methods: {
    loadNotes() {
      this.loading = true;
      this.loadError = "";
      const cache = [];

      return this.$db
        .table("notes")
        .each((item) => cache.push(item))
        .then(() => {
          cache.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
          this.notes = cache;
        })
        .catch(() => {
          this.loadError = "Could not read local IndexedDB storage. Please check browser storage permissions.";
        })
        .finally(() => {
          this.loading = false;
        });
    },
    resetFilters() {
      this.search = "";
      this.filterMode = "all";
    },
    noteExcerpt(note) {
      return extractExcerpt(note.content, 140);
    },
    formatDate(timestamp) {
      if (!timestamp) return "";
      try {
        return new Intl.DateTimeFormat(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(timestamp));
      } catch (e) {
        return new Date(timestamp).toLocaleString();
      }
    },
    handleGlobalKeydown(event) {
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        document.activeElement &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        event.preventDefault();
        if (this.$refs.searchInput && typeof this.$refs.searchInput.focus === "function") {
          this.$refs.searchInput.focus();
        }
      }
    },
  },
  mounted() {
    this.loadNotes();
    window.addEventListener("keydown", this.handleGlobalKeydown);
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.handleGlobalKeydown);
  },
};
</script>
