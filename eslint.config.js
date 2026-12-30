import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.worker } },
  },
  { files: ['scripts/**/*.js', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
  // Callbacks passed to the browser run inside the page.
  { files: ['tests/e2e/**/*.js'], languageOptions: { globals: globals.browser } },
];
