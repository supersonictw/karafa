import Vue from 'vue';
import Vuetify from 'vuetify/lib/framework';

Vue.use(Vuetify);

function getInitialDarkPreference() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return true;
  }
  const saved = window.localStorage.getItem('karafa-theme');
  if (saved === 'light') return false;
  if (saved === 'dark') return true;
  return true;
}

export default new Vuetify({
  theme: {
    dark: getInitialDarkPreference(),
    options: {
      customProperties: true,
    },
    themes: {
      dark: {
        primary: '#F59E0B',
        secondary: '#94A3B8',
        accent: '#FBBF24',
        error: '#F87171',
        info: '#60A5FA',
        success: '#34D399',
        warning: '#FBBF24',
      },
      light: {
        primary: '#B45309',
        secondary: '#57534E',
        accent: '#D97706',
        error: '#DC2626',
        info: '#2563EB',
        success: '#059669',
        warning: '#D97706',
      },
    },
  },
});
