# Tech Stack

## Smart Contracts
- **Language**: Solidity 0.8.x
- **Framework**: Hardhat 2.26.3
- **Testing**: Hardhat test suite with Chai matchers
- **Libraries**:
  - OpenZeppelin Contracts 5.0.2
  - BoringSolidity (Abracadabra fork)
  - Solady 0.0.281
  - Uniswap V3 contracts

## Frontend
- **Framework**: React 18.3.1 with TypeScript 5.9.2
- **Build Tool**: Vite 5.4.14
- **Styling**: TailwindCSS 3.4.0
- **State Management**: Zustand + React Query (TanStack Query)
- **Blockchain Interaction**:
  - Wagmi 2.14.12 (wallet connections)
  - Viem 2.23.5 (type-safe contract interactions)
  - Ethers.js 6.13.4 (blockchain utilities)
- **UI Components**: Lucide React icons

## Development Tools
- **Package Manager**: pnpm 9.12.2
- **Monorepo**: pnpm workspace
- **Type Generation**: TypeChain for contract bindings
- **Linting**: ESLint 9 with TypeScript parser
- **Formatting**: Prettier 3.3.3 with import sorting
- **Node Version**: Managed via .node-version file

## Testing
- **Contract Tests**: Hardhat test runner
- **Test Utilities**: Hardhat network helpers, time manipulation
- **Coverage**: Hardhat coverage plugin available

## Deployment
- **Local**: Hardhat node with auto-mining control
- **Scripts**: Shell scripts for orchestration
- **Data Management**: JSON-based deployment tracking