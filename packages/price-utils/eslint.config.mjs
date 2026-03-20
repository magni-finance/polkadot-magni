import typescriptParser from '@typescript-eslint/parser';

import baseConfig from '../../config/eslint/eslint.config.base.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    ignores: ['src/__tests__'],
  },
];
