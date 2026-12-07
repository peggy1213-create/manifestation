import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // These tests never touch CSS; stop Vite loading the Tailwind PostCSS plugin,
  // which only works inside the Next build.
  css: { postcss: { plugins: [] } },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // Domain logic only. Pages and components are covered by Playwright.
    include: [
      'src/core/**/*.test.ts',
      'src/storage/**/*.test.ts',
      'src/i18n/**/*.test.ts',
      'src/design/**/*.test.ts',
      'src/content/**/*.test.ts',
    ],
    environment: 'node',
  },
});
