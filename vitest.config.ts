import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./inertia', import.meta.url)),
      '@generated': fileURLToPath(new URL('./.adonisjs/client', import.meta.url)),
      '#calendar_types': fileURLToPath(new URL('./app/calendar_types.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'happy-dom',
    // Pure server logic (rules, ical, validators) is tested here too: no DB needed.
    include: ['inertia/**/*.spec.ts', 'app/**/*.spec.ts'],
  },
})
