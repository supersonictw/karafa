<template>
  <div class="karafa-shell karafa-shell--reading">
    <!-- Not found state -->
    <div v-if="notFound" class="karafa-surface pa-10 text-center">
      <v-icon size="40" style="color: var(--karafa-text-muted);" class="mb-3">mdi-file-question-outline</v-icon>
      <h1 class="text-h6 font-weight-semibold mb-2">Note not found</h1>
      <p class="text-body-2 mb-5" style="color: var(--karafa-text-secondary);">
        This note may have been deleted or does not exist in your browser's local storage.
      </p>
      <v-btn color="primary" depressed to="/" class="text-none" :style="{ color: 'var(--karafa-accent-ink)' }">
        Back to Notes
      </v-btn>
    </div>

    <!-- Loading skeleton -->
    <div v-else-if="loading" class="karafa-surface pa-6" aria-busy="true">
      <v-skeleton-loader type="heading, paragraph, paragraph, paragraph"></v-skeleton-loader>
    </div>

    <!-- Note view -->
    <template v-else>
      <div class="d-flex flex-wrap align-center justify-space-between mb-4" style="gap: 10px;">
        <v-btn outlined small to="/" class="text-none">
          <v-icon left small>mdi-arrow-left</v-icon>
          Notes
        </v-btn>

        <div class="d-flex align-center" style="gap: 8px;">
          <v-btn
            v-if="content"
            outlined
            small
            class="text-none"
            @click="copyMarkdown"
          >
            <v-icon left small>mdi-content-copy</v-icon>
            Copy
          </v-btn>
          <v-btn
            outlined
            small
            color="error"
            class="text-none"
            @click="deleteDialog = true"
          >
            <v-icon left small>mdi-delete-outline</v-icon>
            Delete
          </v-btn>
          <v-btn
            color="primary"
            depressed
            small
            :to="`/editor/${uuid}`"
            class="text-none font-weight-medium"
            :style="{ color: 'var(--karafa-accent-ink)' }"
          >
            <v-icon left small>mdi-pencil-outline</v-icon>
            Edit
          </v-btn>
        </div>
      </div>

      <article class="karafa-surface pa-6 pa-sm-8">
        <header
          class="d-flex flex-wrap align-center justify-space-between pb-4 mb-6 text-caption karafa-tabular"
          style="border-bottom: 1px solid var(--karafa-border); color: var(--karafa-text-muted); gap: 8px;"
        >
          <div class="d-flex align-center flex-wrap" style="gap: 10px;">
            <span v-if="updatedAt">Updated {{ formatDate(updatedAt) }}</span>
            <span v-if="content">· {{ stats.words }} words · {{ stats.readingMinutes }} min read</span>
          </div>
          <span v-if="isEncrypted" class="karafa-lock-pill">
            <v-icon x-small color="primary">mdi-lock-check-outline</v-icon>
            {{ isV2 ? "AES-256-GCM" : "Encrypted (Legacy)" }}
          </span>
        </header>

        <div
          v-if="render"
          id="preview"
          class="karafa-prose mx-auto"
          v-html="render"
        ></div>
        <p v-else-if="!passwordDialog" class="text-body-2 mb-0" style="color: var(--karafa-text-muted);">
          This note has no content.
        </p>
      </article>
    </template>

    <!-- Delete confirmation dialog -->
    <v-dialog v-model="deleteDialog" max-width="380">
      <v-card class="karafa-surface">
        <v-card-title class="text-subtitle-1 font-weight-semibold">Delete this note?</v-card-title>
        <v-card-text class="text-body-2" style="color: var(--karafa-text-secondary);">
          This action permanently removes the note from your browser's IndexedDB storage and cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text small class="text-none" :disabled="deleting" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn color="error" depressed small class="text-none" :loading="deleting" @click="deleteThis">
            Delete Note
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Password prompt for encrypted note -->
    <v-dialog v-model="passwordDialog" persistent max-width="400">
      <v-card class="karafa-surface">
        <v-card-title class="text-subtitle-1 font-weight-semibold">
          <v-icon left small color="primary">mdi-lock-outline</v-icon>
          Unlock Encrypted Note
        </v-card-title>
        <v-card-text>
          <p class="text-body-2 mb-3" style="color: var(--karafa-text-secondary);">
            This note is encrypted. Enter your password to read it.
          </p>
          <v-text-field
            v-model="decryptPassword"
            :type="showDecryptPassword ? 'text' : 'password'"
            :append-icon="showDecryptPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            @click:append="showDecryptPassword = !showDecryptPassword"
            label="Password"
            outlined
            dense
            autofocus
            :error-messages="decryptError"
            :disabled="decrypting"
            @input="decryptError = ''"
            @keyup.enter="decryptNote"
          ></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text small class="text-none" :disabled="decrypting" @click="$router.push('/')">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            depressed
            small
            class="text-none"
            :style="{ color: 'var(--karafa-accent-ink)' }"
            :loading="decrypting"
            :disabled="!decryptPassword || decrypting"
            @click="decryptNote"
          >
            Decrypt
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { decrypt, isV2Ciphertext } from "@/utils/crypto";
import { renderMarkdown, estimateReadingStats } from "@/utils/markdown";
import { EventBus } from "@/utils/eventBus";

export default {
  name: "ViewerView",
  props: {
    uuid: {
      type: String,
      required: true,
    },
  },
  data: () => ({
    content: "",
    updatedAt: null,
    isEncrypted: false,
    isV2: false,
    loading: true,
    notFound: false,
    deleteDialog: false,
    deleting: false,
    passwordDialog: false,
    decryptPassword: "",
    showDecryptPassword: false,
    decryptError: "",
    decrypting: false,
    originalEncryptedContent: null,
  }),
  computed: {
    render() {
      return renderMarkdown(this.content);
    },
    stats() {
      return estimateReadingStats(this.content);
    },
  },
  methods: {
    formatDate(timestamp) {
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
    async copyMarkdown() {
      try {
        await navigator.clipboard.writeText(this.content);
        EventBus.$emit("show-snackbar", { text: "Markdown copied to clipboard.", color: "success" });
      } catch (e) {
        EventBus.$emit("show-snackbar", { text: "Unable to access clipboard.", color: "error" });
      }
    },
    async deleteThis() {
      if (this.deleting) return;
      this.deleting = true;
      try {
        await this.$db.table("notes").delete(this.uuid);
        this.deleteDialog = false;
        EventBus.$emit("show-snackbar", { text: "Note deleted.", color: "info" });
        this.$router.replace("/");
      } catch (err) {
        EventBus.$emit("show-snackbar", { text: "Failed to delete note.", color: "error" });
      } finally {
        this.deleting = false;
      }
    },
    async decryptNote() {
      if (!this.originalEncryptedContent || !this.decryptPassword || this.decrypting) {
        return;
      }
      this.decrypting = true;
      this.decryptError = "";
      try {
        const decrypted = await decrypt(this.originalEncryptedContent, this.decryptPassword);
        this.content = decrypted;
        this.decryptPassword = "";
        this.passwordDialog = false;
      } catch (err) {
        this.decryptError = "Incorrect password. Please try again.";
      } finally {
        this.decrypting = false;
      }
    },
  },
  created() {
    this.$db
      .table("notes")
      .get(this.uuid)
      .then((note) => {
        if (!note) {
          this.notFound = true;
          return;
        }
        this.updatedAt = note.updated_at || note.created_at || null;
        this.isEncrypted = Boolean(note.encrypted);
        if (note.encrypted) {
          this.originalEncryptedContent = note.content;
          this.isV2 = isV2Ciphertext(note.content);
          this.passwordDialog = true;
        } else {
          this.content = note.content || "";
        }
      })
      .catch(() => {
        this.notFound = true;
      })
      .finally(() => {
        this.loading = false;
      });
  },
};
</script>
