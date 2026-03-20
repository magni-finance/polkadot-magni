import typescriptParser from '@typescript-eslint/parser';

import baseConfig from '../../config/eslint/eslint.config.base.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    env: {
      es6: true,
      node: true,
      mocha: true,
    },
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Allow default exports in Hardhat config
    files: ['hardhat.config.ts'],
    rules: {
      'import/no-default-export': 'off',
    },
  },
  {
    // Ignore Solidity files and generated types
    ignores: ['**/*.sol', 'typechain-types/**', 'artifacts/**', 'cache/**'],
  },
];
