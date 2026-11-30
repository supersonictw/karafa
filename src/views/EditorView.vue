<template>
  <div class="karafa-shell">
    <!-- Not found state when editing invalid UUID -->
    <div v-if="notFound" class="karafa-surface pa-10 text-center">
      <v-icon size="40" style="color: var(--karafa-text-muted);" class="mb-3">mdi-file-question-outline</v-icon>
      <h1 class="text-h6 font-weight-semibold mb-2">Note not found</h1>
      <p class="text-body-2 mb-5" style="color: var(--karafa-text-secondary);">
        This note may have been deleted or does not exist in your local storage.
      </p>
      <v-btn color="primary" depressed to="/" class="text-none" :style="{ color: 'var(--karafa-accent-ink)' }">
        Back to Notes
      </v-btn>
    </div>

    <!-- Loading existing note -->
    <div v-else-if="loadingNote" class="karafa-surface pa-6" aria-busy="true">
      <v-skeleton-loader type="heading, paragraph, paragraph"></v-skeleton-loader>
    </div>

    <!-- Editor workspace -->
    <template v-else>
      <div class="d-flex flex-wrap align-center justify-space-between mb-4" style="gap: 12px;">
        <div class="d-flex align-center" style="min-width: 0; gap: 10px;">
          <v-btn outlined small to="/" class="text-none">
            <v-icon left small>mdi-arrow-left</v-icon>
            Back
          </v-btn>
          <div style="min-width: 0;">
            <div class="text-subtitle-1 font-weight-semibold text-truncate" style="max-width: 420px;">
              {{ derivedTitle }}
            </div>
            <div class="text-caption karafa-tabular" style="color: var(--karafa-text-muted);">
              {{ uuid ? "Editing note" : "New note" }} · {{ stats.words }} words · {{ stats.chars }} chars
            </div>
          </div>
        </div>

        <div class="d-flex align-center" style="gap: 8px;">
          <v-btn-toggle
            v-model="mobileTab"
            mandatory
            dense
            borderless
            class="d-lg-none karafa-surface pa-1"
            aria-label="Switch between write and preview"
          >
            <v-btn value="write" small text class="text-none">Write</v-btn>
            <v-btn value="preview" small text class="text-none">Preview</v-btn>
          </v-btn-toggle>

          <v-btn
            text
            small
            color="error"
            class="text-none"
            :disabled="!content || saving"
            @click="confirmClear"
          >
            Clear
          </v-btn>
          <v-btn
            color="primary"
            depressed
            small
            class="text-none font-weight-medium"
            :style="{ color: 'var(--karafa-accent-ink)' }"
            :loading="saving"
            :disabled="saving"
            @click="save"
          >
            <v-icon left small>mdi-content-save-outline</v-icon>
            Save
          </v-btn>
        </div>
      </div>

      <div class="karafa-surface overflow-hidden">
        <!-- Markdown formatting toolbar -->
        <div
          class="d-flex flex-wrap align-center px-3 py-2"
          style="border-bottom: 1px solid var(--karafa-border); gap: 4px;"
          role="toolbar"
          aria-label="Markdown formatting"
        >
          <v-btn icon x-small title="Heading" aria-label="Insert heading" @click="insertMarkdown('# ', '')">
            <v-icon small>mdi-format-header-1</v-icon>
          </v-btn>
          <v-btn icon x-small title="Bold" aria-label="Insert bold" @click="insertMarkdown('**', '**')">
            <v-icon small>mdi-format-bold</v-icon>
          </v-btn>
          <v-btn icon x-small title="Italic" aria-label="Insert italic" @click="insertMarkdown('*', '*')">
            <v-icon small>mdi-format-italic</v-icon>
          </v-btn>
          <v-btn icon x-small title="Inline code" aria-label="Insert inline code" @click="insertMarkdown('`', '`')">
            <v-icon small>mdi-code-tags</v-icon>
          </v-btn>
          <v-btn icon x-small title="Bullet list" aria-label="Insert bullet list" @click="insertMarkdown('- ', '')">
            <v-icon small>mdi-format-list-bulleted</v-icon>
          </v-btn>
          <v-btn icon x-small title="Quote" aria-label="Insert blockquote" @click="insertMarkdown('> ', '')">
            <v-icon small>mdi-format-quote-close</v-icon>
          </v-btn>
          <v-btn icon x-small title="Link" aria-label="Insert link" @click="insertMarkdown('[', '](https://)')">
            <v-icon small>mdi-link-variant</v-icon>
          </v-btn>
          <v-spacer />
          <span class="text-caption d-none d-sm-inline" style="color: var(--karafa-text-muted);">
            Ctrl/Cmd + S to save
          </span>
        </div>

        <!-- Split editor & live preview -->
        <v-row no-gutters>
          <v-col
            cols="12"
            lg="6"
            :class="mobileTab === 'preview' ? 'd-none d-lg-block' : ''"
            style="border-right: 1px solid var(--karafa-border);"
          >
            <div class="pa-4">
              <v-textarea
                ref="editorTextarea"
                v-model="content"
                placeholder="# Note title&#10;&#10;Start writing in Markdown..."
                auto-grow
                rows="16"
                flat
                solo
                hide-details
                background-color="transparent"
                class="karafa-editor-input"
                aria-label="Markdown note content"
              />
            </div>
          </v-col>

          <v-col
            cols="12"
            lg="6"
            :class="mobileTab === 'write' ? 'd-none d-lg-block' : ''"
          >
            <div class="pa-6" style="min-height: 360px;">
              <div
                v-if="render"
                id="preview"
                class="karafa-prose karafa-prose--full"
                v-html="render"
              ></div>
              <div v-else class="text-body-2" style="color: var(--karafa-text-muted);">
                Live Markdown preview will appear here.
              </div>
            </div>
          </v-col>
        </v-row>

        <!-- Encryption footer panel -->
        <div
          class="px-5 py-4"
          style="border-top: 1px solid var(--karafa-border); background-color: var(--karafa-surface-subtle);"
        >
          <div class="d-flex flex-wrap align-center" style="gap: 16px;">
            <v-checkbox
              v-model="encrypted"
              label="Encrypt note (AES-256-GCM)"
              hide-details
              dense
              class="mt-0 pt-0"
              @change="passwordError = ''"
            ></v-checkbox>

            <div v-if="encrypted" class="flex-grow-1" style="max-width: 360px; min-width: 220px;">
              <v-text-field
                v-model="password"
                label="Encryption password"
                :type="showPassword ? 'text' : 'password'"
                :append-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                @click:append="showPassword = !showPassword"
                outlined
                dense
                :error-messages="passwordError"
                hint="Passwords cannot be recovered if lost."
                persistent-hint
                autocomplete="new-password"
                @input="passwordError = ''"
              ></v-text-field>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Clear confirmation dialog -->
    <v-dialog v-model="clearDialog" max-width="380">
      <v-card class="karafa-surface">
        <v-card-title class="text-subtitle-1 font-weight-semibold">Clear editor content?</v-card-title>
        <v-card-text class="text-body-2" style="color: var(--karafa-text-secondary);">
          This will clear the current text in the editor. Saved notes in your library are not affected until you save.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text small class="text-none" @click="clearDialog = false">Cancel</v-btn>
          <v-btn color="error" depressed small class="text-none" @click="performClear">Clear</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Password prompt when opening an encrypted note for editing -->
    <v-dialog v-model="passwordDialog" persistent max-width="400">
      <v-card class="karafa-surface">
        <v-card-title class="text-subtitle-1 font-weight-semibold">
          <v-icon left small color="primary">mdi-lock-outline</v-icon>
          Unlock Encrypted Note
        </v-card-title>
        <v-card-text>
          <p class="text-body-2 mb-3" style="color: var(--karafa-text-secondary);">
            Enter the password to decrypt and edit this note.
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
import { v4 as uuid } from "uuid";
import { encrypt, decrypt } from "@/utils/crypto";
import { renderMarkdown, extractTitle, estimateReadingStats } from "@/utils/markdown";
import { EventBus } from "@/utils/eventBus";

const DRAFT_KEY = "karafa-last_update";

export default {
  name: "EditorView",
  props: {
    uuid: {
      type: String,
      required: false,
      default: () => "",
    },
  },
  data: () => ({
    content: "",
    encrypted: false,
    password: "",
    showPassword: false,
    passwordError: "",
    passwordDialog: false,
    decryptPassword: "",
    showDecryptPassword: false,
    decryptError: "",
    decrypting: false,
    originalEncryptedContent: null,
    originalCreatedAt: null,
    loadingNote: false,
    notFound: false,
    saving: false,
    mobileTab: "write",
    clearDialog: false,
  }),
  computed: {
    render() {
      return renderMarkdown(this.content);
    },
    derivedTitle() {
      return extractTitle(this.content);
    },
    stats() {
      return estimateReadingStats(this.content);
    },
  },
  watch: {
    content(val) {
      // Only auto-save drafts for unencrypted new notes to prevent plaintext leakage of encrypted notes
      if (!this.uuid && !this.encrypted) {
        try {
          if (val) {
            localStorage.setItem(DRAFT_KEY, val);
          } else {
            localStorage.removeItem(DRAFT_KEY);
          }
        } catch (e) {
          // Ignore storage quota / privacy mode errors
        }
      }
    },
    encrypted(isEnc) {
      if (isEnc) {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch (e) {
          // Ignore
        }
      }
    },
  },
  methods: {
    insertMarkdown(prefix, suffix) {
      const textarea = this.$refs.editorTextarea && this.$refs.editorTextarea.$el
        ? this.$refs.editorTextarea.$el.querySelector("textarea")
        : null;

      if (!textarea) {
        this.content += `${prefix}${suffix}`;
        return;
      }

      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const selected = this.content.slice(start, end);
      this.content =
        this.content.slice(0, start) + prefix + selected + suffix + this.content.slice(end);

      this.$nextTick(() => {
        textarea.focus();
        const cursorPos = start + prefix.length + selected.length;
        textarea.setSelectionRange(cursorPos, cursorPos);
      });
    },
    confirmClear() {
      this.clearDialog = true;
    },
    performClear() {
      this.content = "";
      this.clearDialog = false;
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch (e) {
        // Ignore
      }
    },
    async save() {
      if (this.saving) return;

      if (!this.content || !this.content.trim()) {
        EventBus.$emit("show-snackbar", {
          text: "Please enter some content before saving.",
          color: "warning",
        });
        return;
      }

      if (this.encrypted && !this.password) {
        this.passwordError = "A password is required to encrypt this note.";
        return;
      }

      this.saving = true;
      try {
        const title = extractTitle(this.content);
        let contentToSave = this.content;

        if (this.encrypted) {
          contentToSave = await encrypt(this.content, this.password);
        }

        const now = Date.now();
        const data = {
          uuid: this.uuid || uuid(),
          title,
          content: contentToSave,
          encrypted: this.encrypted,
          created_at: this.originalCreatedAt || now,
          updated_at: now,
        };

        if (this.uuid) {
          await this.$db.table("notes").put(data);
        } else {
          await this.$db.table("notes").add(data);
        }

        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch (e) {
          // Ignore
        }

        EventBus.$emit("show-snackbar", {
          text: "Note saved successfully.",
          color: "success",
        });
        this.$router.replace("/");
      } catch (err) {
        EventBus.$emit("show-snackbar", {
          text: "Failed to save note. Please try again.",
          color: "error",
        });
      } finally {
        this.saving = false;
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
        this.password = this.decryptPassword;
        this.decryptPassword = "";
        this.passwordDialog = false;
      } catch (err) {
        this.decryptError = "Incorrect password. Please try again.";
      } finally {
        this.decrypting = false;
      }
    },
    handleKeydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!this.passwordDialog) {
          this.save();
        }
      }
    },
  },
  created() {
    if (this.uuid) {
      this.loadingNote = true;
      this.$db
        .table("notes")
        .get(this.uuid)
        .then((note) => {
          if (!note) {
            this.notFound = true;
            return;
          }
          this.originalCreatedAt = note.created_at || Date.now();
          if (note.encrypted) {
            this.encrypted = true;
            this.originalEncryptedContent = note.content;
            this.passwordDialog = true;
          } else {
            this.content = note.content || "";
          }
        })
        .catch(() => {
          this.notFound = true;
        })
        .finally(() => {
          this.loadingNote = false;
        });
    } else {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) {
          this.content = draft;
        }
      } catch (e) {
        // Ignore
      }
    }
  },
  mounted() {
    window.addEventListener("keydown", this.handleKeydown);
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.handleKeydown);
  },
};
</script>
