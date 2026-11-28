// @ts-check
import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/.expo/', '**/web-build/']),

  {
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
  },

  js.configs.recommended,
  tseslint.configs.recommended,
  comments.recommended,

  {
    rules: {
      // No `any`. When one is genuinely unavoidable, disable the rule on that
      // line and say why:
      //   // eslint-disable-next-line @typescript-eslint/no-explicit-any -- <reason>
      '@typescript-eslint/no-explicit-any': 'error',

      // Every eslint-disable comment must carry a "-- reason" description.
      '@eslint-community/eslint-comments/require-description': [
        'error',
        { ignore: ['eslint-enable'] },
      ],
    },
  },

  // Plain JS files in the repo are Node tooling configs (eslint, babel, metro).
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
);
