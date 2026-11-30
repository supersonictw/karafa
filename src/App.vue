<template>
  <v-app>
    <v-app-bar app flat height="60" class="karafa-topbar">
      <div class="d-flex align-center justify-space-between w-100 mx-auto" style="max-width: 1080px; width: 100%;">
        <div class="d-flex align-center">
          <router-link to="/" class="karafa-brand mr-4" aria-label="Karafa Home">
            <span class="karafa-brand-mark" aria-hidden="true">
              <v-icon small color="primary">mdi-feather</v-icon>
            </span>
            <span>Karafa</span>
          </router-link>

          <nav class="d-none d-sm-flex align-center" aria-label="Main navigation">
            <v-btn
              text
              small
              to="/"
              exact
              class="text-none font-weight-medium mr-1"
            >
              Notes
            </v-btn>
            <v-btn
              text
              small
              to="/about"
              class="text-none font-weight-medium"
            >
              About
            </v-btn>
          </nav>
        </div>

        <div class="d-flex align-center">
          <v-btn
            v-if="isEditorRoute"
            outlined
            small
            to="/"
            class="text-none font-weight-medium mr-2"
          >
            <v-icon left small>mdi-arrow-left</v-icon>
            Notes
          </v-btn>
          <v-btn
            v-else
            color="primary"
            depressed
            small
            to="/editor"
            class="text-none font-weight-medium mr-2"
            :style="{ color: 'var(--karafa-accent-ink)' }"
          >
            <v-icon left small>mdi-plus</v-icon>
            New Note
          </v-btn>

          <v-btn
            icon
            small
            class="d-sm-none mr-1"
            to="/about"
            aria-label="About Karafa"
          >
            <v-icon small>mdi-information-outline</v-icon>
          </v-btn>

          <v-btn
            icon
            small
            @click="toggleTheme"
            :aria-label="themeToggleLabel"
            :title="themeToggleLabel"
          >
            <v-icon small>{{ $vuetify.theme.dark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
          </v-btn>
        </div>
      </div>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>

    <v-snackbar
      v-model="snackbar"
      :color="snackbarColor"
      timeout="3200"
      bottom
      right
      role="status"
      aria-live="polite"
    >
      {{ snackbarText }}
      <template v-slot:action="{ attrs }">
        <v-btn text small v-bind="attrs" @click="snackbar = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script>
import { EventBus } from "@/utils/eventBus";

export default {
  name: "App",
  data: () => ({
    snackbar: false,
    snackbarText: "",
    snackbarColor: "success",
  }),
  computed: {
    isEditorRoute() {
      return this.$route.path === "/editor" || this.$route.path.startsWith("/editor/");
    },
    themeToggleLabel() {
      return this.$vuetify.theme.dark ? "Switch to light theme" : "Switch to dark theme";
    },
  },
  methods: {
    toggleTheme() {
      this.$vuetify.theme.dark = !this.$vuetify.theme.dark;
      try {
        localStorage.setItem("karafa-theme", this.$vuetify.theme.dark ? "dark" : "light");
      } catch (e) {
        // Ignore storage quota / privacy mode errors
      }
    },
    handleSnackbar({ text, color }) {
      this.snackbarText = text;
      this.snackbarColor = color || "success";
      this.snackbar = true;
    },
  },
  created() {
    EventBus.$on("show-snackbar", this.handleSnackbar);
  },
  beforeDestroy() {
    EventBus.$off("show-snackbar", this.handleSnackbar);
  },
};
</script>
