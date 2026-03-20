const baseConfig = require('../../config/prettier/.prettierrc.js');

module.exports = {
  ...baseConfig,
  plugins: [...baseConfig.plugins, 'prettier-plugin-solidity'],
  overrides: [
    {
      files: '*.sol',
      options: {
        parser: 'solidity-parse',
        printWidth: 120,
        tabWidth: 4,
        useTabs: false,
        singleQuote: false,
        bracketSpacing: false,
      },
    },
    {
      files: '*.ts',
      options: {
        parser: 'typescript',
        printWidth: 160,
      },
    },
  ],
};