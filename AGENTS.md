# Repository Guidelines

## Project Structure & Modules
- Monorepo managed by pnpm. Workspace packages live in `packages/*`:
  - `packages/contracts` (Hardhat + Solidity, tests in `test/`)
  - `packages/frontend` (Vite + React + Tailwind, app code in `src/`)
  - `packages/common`, `packages/typechain`, `packages/deployment`, `packages/price-utils`
- Documentation in `docs/` (architecture, deployment). Root configs in `config/`.

## Build, Test, and Development
- Install and bootstrap: `pnpm install`
- Build all packages: `pnpm build`
- Clean artifacts: `pnpm clean`
- Lint/format check: `pnpm lint` | Autofix: `pnpm lint:fix` | Format: `pnpm format`
- Test all packages: `pnpm test`
- Per‑package examples:
  - Contracts: `pnpm --filter @IHB1-Foundation/magni-contracts test` | `build`
  - Frontend dev: `pnpm --filter frontend dev` | build: `pnpm --filter frontend build`
  - Price utils coverage: `pnpm --filter @IHB1-Foundation/magni-price-utils test:coverage`

## Coding Style & Naming
- EditorConfig: UTF-8, LF, 2-space indent.
- Prettier (single quotes, width 120) with sorted imports.
- ESLint v9 baseline; no default exports (except config files). Import order enforced.
- Naming: camelCase for vars/functions (`getUserPosition`), PascalCase for types/classes (`PositionService`), UPPER_CASE for constants (`MAX_BPS`).

## Testing Guidelines
- Contracts: Hardhat + Mocha/Chai; place tests in `packages/contracts/test/*.ts`. Run with `pnpm --filter @IHB1-Foundation/magni-contracts test`.
- Price utils: Mocha + NYC; keep unit tests in `src/**/__tests__` or `*.test.ts`. Target meaningful coverage.
- Frontend: e2e scaffolding under `packages/frontend/tests/`; add unit tests colocated next to components when applicable.

## Commit & Pull Requests
- Follow Conventional Commits: `feat(scope): summary`, `fix`, `chore`, `ci`, `style` (e.g., `feat(frontend): add network selector`).
- PRs must include: clear description, linked issues, test plan, CI green, and screenshots for UI changes.
- Keep PRs focused and small; update docs in `docs/` when behavior or interfaces change.

## Environment & Security
- Node `22.17.0`, pnpm `9.x`. Never commit secrets; use `.env.*` (e.g., `packages/frontend/.env.local`) and `.env` for contracts. Add new env keys to docs and examples.
