import { configApp } from '@adonisjs/eslint-config'
import { vue } from '@adonisjs/eslint-config/vue'

export default configApp(
  {
    ignores: ['build/**', 'public/assets/**', 'auto-imports.d.ts', 'components.d.ts'],
  },
  ...vue,
  {
    name: 'inertia-vue ts overrides',
    files: ['inertia/**/*.ts'],
    rules: {
      'vue/component-api-style': 'off',
    },
  },
  {
    name: 'shared value lists',
    files: ['inertia/**/*.{ts,vue}'],
    rules: {
      // app/calendar_types.ts holds the rule constants the pages share with the server.
      '@adonisjs/no-backend-import-in-frontend': ['error', { allowed: ['#calendar_types'] }],
    },
  }
)
