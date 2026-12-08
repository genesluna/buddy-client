import sonarjs from 'eslint-plugin-sonarjs';
import tsParser from '@typescript-eslint/parser';

const cognitiveComplexity = Number(process.env.QG_SMELLS_COMPLEXITY) || 15;

const rules = {
  ...sonarjs.configs.recommended.rules,
  'sonarjs/cognitive-complexity': ['error', cognitiveComplexity],
  'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
  // Security hotspots belong to the Semgrep lane; reporting them here too would double count.
  'sonarjs/pseudo-random': 'off',
  'sonarjs/no-hardcoded-ip': 'off',
  'sonarjs/no-hardcoded-passwords': 'off',
  'sonarjs/publicly-writable-directories': 'off',
  'sonarjs/no-os-command-from-path': 'off',
  'sonarjs/x-powered-by': 'off',
  'sonarjs/content-length': 'off',
  'sonarjs/todo-tag': 'off',
};

// This lane loads only `sonarjs`, so an `eslint-disable` that names a rule of the main lint
// (`@typescript-eslint/*`, `react-hooks/*`, ...) fails here with "rule not found".
// `noInlineConfig` only trades that for "directive has no effect", so the foreign namespaces
// resolve to a rule that never fires instead.
const inertRule = { meta: { schema: [] }, create: () => ({}) };
const inertPlugin = {
  rules: new Proxy({}, { get: () => inertRule, has: () => true }),
};
const foreignPlugins = {
  '@typescript-eslint': inertPlugin,
  'react-hooks': inertPlugin,
  '@next/next': inertPlugin,
  boundaries: inertPlugin,
  'jsx-a11y': inertPlugin,
  import: inertPlugin,
  react: inertPlugin,
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/coverage/**',
      '**/*.d.ts',
      '**/*.test.ts',
      '**/*.test.tsx',
      '**/app/_components/ui/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    plugins: { sonarjs, ...foreignPlugins },
    // The inert rule never fires, so every foreign directive would otherwise be reported as unused.
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules,
  },
];
