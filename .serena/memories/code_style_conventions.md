# Code Style and Conventions

## TypeScript/JavaScript
- **Type Safety**: Strict TypeScript configuration
- **Naming Conventions**:
  - Components: PascalCase (e.g., `UserProfile`)
  - Functions/Variables: camelCase (e.g., `getUserData`)
  - Constants: UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`)
  - Files: kebab-case for utilities, PascalCase for components

## Solidity
- **Version**: Pragma solidity ^0.8.0
- **Style**: Following Solidity style guide
- **Formatting**: Via prettier-plugin-solidity
- **Naming**:
  - Contracts: PascalCase
  - Functions: camelCase
  - State variables: camelCase with underscore prefix for private
  - Constants: UPPER_SNAKE_CASE

## Formatting Rules (Prettier)
- **Line Width**: 120 characters
- **Quotes**: Single quotes
- **Trailing Commas**: Always
- **Import Ordering**: 
  1. Hardhat imports
  2. Ethers/Wagmi/Viem imports
  3. Chai imports
  4. External packages
  5. Local imports
- **Import Separation**: Blank lines between groups

## ESLint Configuration
- **Parser**: TypeScript ESLint parser
- **Extends**: Prettier compatibility
- **React**: React and React Hooks plugins
- **Mocha**: Test file linting

## Git Conventions
- **Branch Strategy**: Feature branches
- **Commit Messages**: Descriptive, present tense
- **PR Process**: Review required before merge

## File Organization
- **Tests**: Located in `test/` directories
- **Deployment Scripts**: In `deploy/` directories
- **Utilities**: In `lib/` or `utils/` directories
- **Components**: Organized by feature in frontend