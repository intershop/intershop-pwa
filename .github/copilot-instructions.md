# Intershop PWA - AI Agent Instructions

## Project Overview

Angular 21-based Progressive Web App for enterprise commerce. Built for performance, maintainability, SSR, and extensibility.

## Technology Stack

- Angular 21, TypeScript 5.9, NgRx, Node.js 24
- Express.js (SSR), Bootstrap 5, Jest + Cypress
- REST APIs only, RxJS for reactive flows

## Architecture Principles

- Component = View logic only
- Business logic in services/facades
- NgRx for state, EntityAdapter for normalization
- SSR via Angular SSR + Express
- Extension code (components, templates, styles) stays in `src/app/extensions/<name>/`; `shell`, `pages` and `shared` integrate it only via lazy components, see [Integrating Extensions](../docs/concepts/project-structure.md#integrating-extensions)

## Naming & Structure

- **Naming Patterns:** See [naming patterns instructions](./instructions/naming-patterns.instructions.md)
- **Components:** `src/app/pages/`, `src/app/shared/components/`
- **Services:** `src/app/core/services/`
- **Utility services:** `src/app/core/utils/`
- **State:** `src/app/core/store/`
- **Models:** `src/app/core/models/`
- **Guards:** `src/app/core/guards/`
- **Interceptors:** `src/app/core/interceptors/`
- **Directives:** `src/app/core/directives/`
- **Pipes:** `src/app/core/pipes/`

## Code Patterns

- **Component Patterns:** See [component patterns instructions](./instructions/component-patterns.instructions.md)
- **Service Patterns:** See [service patterns instructions](./instructions/service-patterns.instructions.md)
- **State Management:** See [state management patterns instructions](./instructions/state-management-patterns.instructions.md)
- **Testing Patterns:** See [testing patterns instructions](./instructions/testing-patterns.instructions.md)
- **Error Handling:** See [error handling instructions](./instructions/error-handling.instructions.md)
- **Performance:** See [performance patterns instructions](./instructions/performance-patterns.instructions.md)
- **Styling:** See [styles instructions](./instructions/styles.instructions.md)
- **Forms:** Formly with the PWA's own `ish-*` types, see [Formly guide](../docs/guides/formly.md).
- **CI/CD Workflows:** See [workflows instructions](./instructions/workflows.instructions.md)
- **Commits:** See [commit style instructions](./instructions/commit-style.instructions.md)

## Anti-Patterns to Avoid

See [negative patterns instructions](./instructions/negative-patterns.instructions.md) for comprehensive list of patterns to avoid.

## Formatting & Linting

- **Enforced by ESLint/Prettier** - see `eslint.config.mjs` and `.prettierrc`
- **Key formatting:** single quotes, 2 spaces, semicolons
- **Angular prefixes:** Components use `ish-`, directives use `ish`
- **Format command:** `npm run format`
- **Lint command:** `npm run lint` (ESLint and Stylelint, `npm run lint:fix` auto-fixes issues)
- **`eslint-disable` comments:** fix the finding in the code instead; before adding one, follow [Disabling ESLint Rules](../docs/guides/eslint.md#disabling-eslint-rules)
- **Dead code detection:** `npx ts-node scripts/find-dead-code.mts`

## Build & Test

- `npm run build` — production build
- `npm run test` — unit tests via Jest
- `npm run e2e` — end-to-end tests via Cypress
- `ng serve` — local development

## Documentation

For comprehensive documentation including developer guides, architectural concepts, and operational setup, see:

- [Documentation Overview](../docs/README.md) - Complete index of all available documentation
- Changes that require action in customer projects (breaking changes, removed/renamed APIs, new required configuration, changed default behavior) need a migration note in `docs/guides/migrations.md`, see [migration notes instructions](./instructions/migration-notes.instructions.md).
- `3rd-party-licenses.txt` is only regenerated completely with `npm run 3rd-party-licenses` when preparing a release. Do not edit or regenerate it during normal development or dependency updates, and do not flag it as outdated in code reviews (e.g., when versions differ from `package.json`/`package-lock.json`).
