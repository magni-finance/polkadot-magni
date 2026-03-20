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
    // Exclude files not in the TypeScript project
    ignores: ['generate-quicktype.ts', 'src/contract-type.ts', 'src/token-type.ts'],
  },
];
