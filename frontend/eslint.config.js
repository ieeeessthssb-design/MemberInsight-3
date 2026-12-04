import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // src/components/ui/** and the use-mobile hook are generated/vendored by the
  // shadcn CLI (`npx shadcn add ...`) and regenerated wholesale on future runs —
  // treat them like vendor code rather than linting our own conventions into them.
  globalIgnores(['dist', 'src/components/ui/**', 'src/hooks/use-mobile.js']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
