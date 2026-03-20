# Task Completion Checklist

When completing any development task in the Magni Finance monorepo, follow this checklist:

## Before Starting Work
1. ✓ Check git status: `git status`
2. ✓ Create feature branch: `git checkout -b feature/description`
3. ✓ Pull latest changes: `git pull origin main`
4. ✓ Install dependencies: `pnpm install`

## During Development

### For Smart Contract Changes
1. ✓ Write/modify contracts in `packages/contracts/contracts/`
2. ✓ Add/update tests in `packages/contracts/test/`
3. ✓ Compile: `cd packages/contracts && pnpm run build`
4. ✓ Run tests: `cd packages/contracts && pnpm test`
5. ✓ Export updates: `cd packages/contracts && ./export.ts`

### For Frontend Changes
1. ✓ Implement changes in `packages/frontend/src/`
2. ✓ Test locally: `cd packages/frontend && pnpm run dev`
3. ✓ Build check: `cd packages/frontend && pnpm run build`

### For Shared Package Changes
1. ✓ Update code in respective package
2. ✓ Build package: `cd packages/<name> && pnpm run build`
3. ✓ Rebuild dependent packages: `pnpm run build` (from root)

## Before Committing

### Code Quality Checks
```bash
# Run all quality checks
pnpm run lint        # Check for linting issues
pnpm run lint:fix    # Auto-fix issues
pnpm run format:check # Verify formatting
pnpm test           # Run all tests
```

### Specific Package Checks
```bash
# For contracts
cd packages/contracts
pnpm run lint
pnpm test

# For frontend
cd packages/frontend
pnpm run lint:strict  # Strict linting with zero warnings
pnpm run build       # Ensure production build works
```

## Final Steps
1. ✓ Stage changes: `git add .`
2. ✓ Review changes: `git diff --staged`
3. ✓ Commit with descriptive message: `git commit -m "feat: description"`
4. ✓ Push to remote: `git push origin feature/branch-name`
5. ✓ Create Pull Request with description of changes

## Common Issues to Check
- [ ] All TypeScript types are properly defined
- [ ] No console.log statements in production code
- [ ] Contract changes include corresponding test updates
- [ ] Frontend changes work with both local and testnet deployments
- [ ] Package dependencies are properly declared
- [ ] Build succeeds for all packages: `pnpm run build`

## Performance Considerations
- [ ] Contract gas optimization checked with `REPORT_GAS=true pnpm test`
- [ ] Frontend bundle size reasonable: check `pnpm run build` output
- [ ] No unnecessary re-renders in React components
- [ ] Efficient data fetching patterns used
