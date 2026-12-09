import js from '@eslint/js'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'playwright-report', 'test-results']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite(),
    ],
    plugins: { react },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Sécurité d’abord (AGENTS.md §4 bis) : la machine l’impose.
      'react/no-danger': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'off',
      '@typescript-eslint/no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        { object: 'localStorage', message: 'Aucun secret ni jeton dans le stockage du navigateur.' },
        { object: 'sessionStorage', message: 'Aucun secret ni jeton dans le stockage du navigateur.' },
        { object: 'window', property: 'localStorage', message: 'Aucun secret ni jeton dans le stockage du navigateur.' },
        { object: 'window', property: 'sessionStorage', message: 'Seule exception : l’état du flux OIDC, dans src/shared/auth/oidc.ts.' },
      ],
      // Le stockage passé tel quel (ex. `{ store: sessionStorage }`) n'est pas un accès de propriété : interdit aussi.
      'no-restricted-globals': ['error', 'localStorage', 'sessionStorage'],
    },
  },
  {
    files: ['src/test/**', '**/*.test.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
