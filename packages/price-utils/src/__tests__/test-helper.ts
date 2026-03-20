/* eslint-disable import/no-extraneous-dependencies */
import { use } from 'chai';
import chaiAsPromised from 'chai-as-promised';

// Extend Chai with additional assertions
use(chaiAsPromised);

// Export configured expect
export { expect } from 'chai';

// Mock data for testing
export const mockPriceData = {
  BTC: {
    symbol: 'BTC',
    price: 50000,
    timestamp: Date.now(),
    source: 'coingecko' as const,
    currency: 'USD' as const,
  },
  ETH: {
    symbol: 'ETH',
    price: 3000,
    timestamp: Date.now(),
    source: 'coingecko' as const,
    currency: 'USD' as const,
  },
  SOL: {
    symbol: 'SOL',
    price: 100,
    timestamp: Date.now(),
    source: 'pyth' as const,
    currency: 'USD' as const,
  },
};

// Helper function to create mock fetch responses
export function createMockFetchResponse(data: any, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data),
    headers: new Headers(),
    redirected: false,
    statusText: 'OK',
    type: 'basic',
    url: '',
    clone() {
      return this;
    },
    body: null,
    bodyUsed: false,
    arrayBuffer: async () => new ArrayBuffer(0),
    blob: async () => new Blob(),
    formData: async () => new FormData(),
  } as Response;
}

// Test timeout helper
export const TEST_TIMEOUT = {
  FAST: 1000,
  NORMAL: 5000,
  SLOW: 10000,
  VERY_SLOW: 20000,
};

// Helper to wait for a specific time
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
