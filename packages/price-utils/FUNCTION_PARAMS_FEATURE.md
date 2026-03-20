# Function Parameters Feature for CustomContractFetcher

## Overview
Enhanced the `CustomContractFetcher` class to support passing arguments to contract functions when fetching prices. This allows integration with more complex oracle contracts that require parameters like token addresses, timestamps, or other data.

## Features Added

### 1. Static Function Arguments
You can now pass static arguments that will be used every time the function is called:

```typescript
const definition = {
  symbol: 'WETH',
  contractConfig: {
    address: '0x...',
    abi: ['function getTokenPriceInUSD(address token) returns (uint256)'],
    functionName: 'getTokenPriceInUSD',
    functionArgs: [WETH_ADDRESS], // Static argument
  },
  // ... rest of definition
};
```

### 2. Dynamic Argument Generation
For arguments that need to be calculated at runtime, use the `argGenerator` function:

```typescript
const definition = {
  symbol: 'HISTORICAL-PRICE',
  contractConfig: {
    address: '0x...',
    abi: ['function getPriceAtTime(address, uint256) returns (uint256)'],
    functionName: 'getPriceAtTime',
  },
  argGenerator: async () => {
    const oneHourAgo = Math.floor(Date.now() / 1000) - 3600;
    return [TOKEN_ADDRESS, oneHourAgo];
  },
  // ... rest of definition
};
```

### 3. Helper Method Support
The `createSimpleOracleDefinition` helper now accepts optional function arguments:

```typescript
const definition = CustomContractFetcher.createSimpleOracleDefinition(
  'USDC',
  '0x...',
  ['function getPriceForToken(address) returns (uint256)'],
  'getPriceForToken',
  6, // decimals
  [USDC_ADDRESS], // function arguments
);
```

## Use Cases

### 1. Token-Specific Price Oracles
Many DeFi protocols have oracles that return prices for specific tokens passed as arguments:
- Compound's price oracle: `getUnderlyingPrice(address cToken)`
- Uniswap V3 oracle: `consult(address tokenIn, uint128 amountIn, uint32 secondsAgo)`

### 2. Historical Price Queries
Fetch prices at specific timestamps for historical analysis:
- `getPriceAtTime(address token, uint256 timestamp)`
- `getAveragePrice(address token, uint256 fromTime, uint256 toTime)`

### 3. Pair Price Calculations
Get prices for token pairs or calculate weighted averages:
- `getPairPrice(address token0, address token1)`
- `getWeightedPrice(address[] tokens, uint256[] weights)`

### 4. Complex Oracle Interactions
Support for oracles with multiple parameters:
- Chainlink aggregator with rounds: `getRoundData(uint80 _roundId)`
- Oracle with confidence intervals: `getPriceWithConfidence(address token, uint256 confidence)`

## Implementation Details

### Interface Changes

**ContractConfig**:
- Added `functionArgs?: any[]` for static arguments

**CustomFetcherDefinition**:
- Added `argGenerator?: () => any[] | Promise<any[]>` for dynamic arguments

### Execution Flow

1. When fetching a price, the system checks for arguments:
   - If `argGenerator` exists, it calls it to get dynamic arguments
   - Otherwise, it uses `functionArgs` if provided
   - If neither exists, calls the function without arguments

2. The contract function is called with the appropriate arguments:
   ```typescript
   const contractCall = args.length > 0
     ? contract[functionName](...args)
     : contract[functionName]();
   ```

## Examples

See `src/examples/custom-contract-example.ts` for comprehensive examples including:
- Example 6: Using function parameters for specific token prices
- Static arguments for token addresses
- Dynamic timestamp generation
- Multiple arguments for pair prices
- Using the helper method with arguments

## Testing

Added comprehensive test suite in `src/__tests__/CustomContractFetcher.test.ts`:
- Static function arguments
- Multiple function arguments
- Dynamic argument generation
- Mixed definitions with and without arguments
- Complex argument types (BigInt, boolean, bytes)

All 58 tests passing, including 7 new tests for parameter functionality.

## Backward Compatibility

This feature is fully backward compatible:
- Existing definitions without arguments continue to work unchanged
- The helper method's `functionArgs` parameter is optional
- No breaking changes to existing APIs