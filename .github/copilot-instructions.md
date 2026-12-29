# Intershop PWA - AI Agent Instructions

## Project Overview

Angular 21-based Progressive Web App for enterprise commerce. Built for performance, maintainability, SSR, and extensibility.

## Technology Stack

- Angular 21, TypeScript 5.9, NgRx, Node.js 24: use only APIs of these versions; the PWA can be behind the latest release
- Express.js (SSR), Bootstrap 5, Jest + Cypress
- REST APIs only, RxJS for reactive flows

## Architecture Principles

- NgRx for state, EntityAdapter for normalization
- Component = View logic only
- Business logic in services/facades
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
- **ICM REST API:** See [REST API instructions](./instructions/rest-api.instructions.md)
- **State Management:** See [state management patterns instructions](./instructions/state-management-patterns.instructions.md)
- **Testing Patterns:** See [testing patterns instructions](./instructions/testing-patterns.instructions.md)
- **Cypress Tests:** See [Cypress patterns instructions](./instructions/cypress-patterns.instructions.md)
- **Error Handling:** See [error handling instructions](./instructions/error-handling.instructions.md)
- **Performance:** See [performance patterns instructions](./instructions/performance-patterns.instructions.md)
- **Styling:** See [styles instructions](./instructions/styles.instructions.md)
- **Forms:** Formly with the PWA's own `ish-*` types, see [Formly guide](../docs/guides/formly.md).
- **Scripts:** See [cross-platform instructions](./instructions/cross-platform.instructions.md)
- **CI/CD Workflows:** See [workflows instructions](./instructions/workflows.instructions.md)
- **Documentation:** See [documentation instructions](./instructions/documentation.instructions.md)
- **Commits:** See [commit style instructions](./instructions/commit-style.instructions.md)

## Anti-Patterns to Avoid

See [negative patterns instructions](./instructions/negative-patterns.instructions.md) for comprehensive list of patterns to avoid.

## Coding Rules

- When requirements are missing or an important point is unclear, name the uncertainty and ask before making a decision with consequences.
- Introduce a shared abstraction only when the change itself has a second use for it.
- Before creating a component, service, pipe, or model, search for an existing one and reuse or extend it.
- For UI changes, follow the [Accessibility Easy Check](../docs/guides/accessibility-easy-check.md).
- Ask before adding a dependency.
- Change a test only when the intended behavior changes; otherwise fix the code.
- Fix an ESLint finding in the code instead of adding an `eslint-disable` comment; for a real exception, follow [Disabling ESLint Rules](../docs/guides/eslint.md#disabling-eslint-rules).

## Formatting & Linting

- **Format command:** `npm run format`
- **Lint command:** `npm run lint` (ESLint and Stylelint, `npm run lint:fix` auto-fixes issues)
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

## Final Report

At the end, report briefly:

- which assumptions you made
- which checks you ran with their results, and which you skipped and why
- known limitations or remaining errors
