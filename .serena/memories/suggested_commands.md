# Suggested Commands for Development

## Essential Development Commands

### Initial Setup
```bash
# Install all dependencies and build packages
pnpm install && pnpm run build
```

### Local Development Environment
```bash
# Terminal 1: Start Hardhat node with contracts
./scripts/local/start-hardhat.sh

# Terminal 2: Start React frontend
./scripts/local/start-react.sh
```

### Build Commands
```bash
# Build all packages in dependency order
pnpm run build

# Build specific package
cd packages/contracts && pnpm run build
cd packages/frontend && pnpm run build
```

### Testing
```bash
# Run all tests across monorepo
pnpm test

# Run contract tests
cd packages/contracts && pnpm test

# Run tests for specific package
pnpm --filter @IHB1-Foundation/magni-contracts test
```

### Code Quality
```bash
# Lint all code
pnpm run lint

# Fix linting issues automatically
pnpm run lint:fix

# Format code
pnpm run format

# Check formatting without changes
pnpm run format:check
```

### Contract Development
```bash
# Compile contracts
cd packages/contracts && pnpm run build

# Clear contract addresses (before redeployment)
cd packages/contracts && ./clear-hardhat-contract-address.sh

# Export contract data to other packages
cd packages/contracts && ./export.ts
```

### Frontend Development
```bash
cd packages/frontend

# Start dev server with hot reload
pnpm run dev

# Build for production
pnpm run build

# Preview production build
pnpm run preview
```

### Clean Build Artifacts
```bash
# Clean all packages
pnpm run clean

# Clean specific package
cd packages/contracts && pnpm run clean
```

### Git/System Commands (Darwin/macOS)
```bash
# Check git status
git status

# View file differences
git diff

# Find files
find . -name "*.sol"

# Search in files (ripgrep recommended)
rg "pattern" --type ts

# List directory contents
ls -la

# Watch for file changes
fswatch -o . | xargs -n1 -I{} echo "Files changed"
```

### Useful Development Patterns
```bash
# Run command in all packages
pnpm run --recursive <command>

# Run command in specific package
pnpm --filter <package-name> <command>

# Run with increased memory (for large builds)
NODE_OPTIONS=--max-old-space-size=8192 pnpm run build
```

### Testing with Hardhat
```bash
# Run specific test file
pnpm hardhat test test/specific-test.ts

# Run with gas reporting
REPORT_GAS=true pnpm test

# Run with coverage
pnpm hardhat coverage
```

## Environment Variables
- `HARDHAT_AUTO_MINE`: Control auto-mining on local node (true/false)
- `NODE_ENV`: Set to 'test' for testing environment
- `SILENT`: Suppress output in export scripts