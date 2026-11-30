module.exports = {
  preset: '@vue/cli-plugin-unit-jest/presets/default',
  setupFiles: ['<rootDir>/tests/unit/setup.js'],
  transformIgnorePatterns: [
    '/node_modules/(?!vuetify)',
  ],
};
