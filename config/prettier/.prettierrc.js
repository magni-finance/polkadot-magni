module.exports = {
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 120,
  proseWrap: 'never',
  plugins: ['@trivago/prettier-plugin-sort-imports'],
  importOrder: ['^hardhat/?(.*)$', '^(ethers|wagmi|viem)/?(.*)$', '^chai/?(.*)$', '^@?\\w', '^[./]'],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,
};
