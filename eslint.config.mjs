import baseConfig from './config/eslint/eslint.config.base.mjs';

export default [
  ...baseConfig,
  {
    // Root-specific configuration
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs'],
    languageOptions: {
      parserOptions: {
        project: false,
      },
    },
  },
];