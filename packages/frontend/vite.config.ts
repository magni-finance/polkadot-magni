import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@IHB1-Foundation/magni-typechain': path.resolve(__dirname, '../../packages/typechain/src/index.ts'),
      '@IHB1-Foundation/magni-common': path.resolve(__dirname, '../../packages/common/src/index.ts'),
      '@IHB1-Foundation/magni-price-utils': path.resolve(__dirname, '../../packages/price-utils/src/index.ts'),
    },
    dedupe: ['ethers'],
  },
});
