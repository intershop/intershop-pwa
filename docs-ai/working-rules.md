# Working Rules

Binding rules for every AI agent working in this repository (Claude Code, GitHub Copilot, or any other tool).

## Goal and Approach

- Work within the existing project and keep changes limited to the requested scope.
- Before changing anything, get an overview of the repository structure, the existing instructions, the Git status, and the established conventions.
  Read in particular `package.json`, `angular.json`, the lock file, and the relevant project, CI, and AI documentation (see [project overview](./project-overview.md)).
- At the start of a session, read the [knowledge base](./knowledge-base/README.md) to continue from the current state.
- Derive architecture, package manager, commands, and test procedures from the repository.
  Use only script names and project rules that actually exist.
- When requirements are missing or an important point is unclear, name the uncertainty and ask before making a decision with consequences.
- Change files only with the file tools of the tool you are running in.
  Write source code with these tools, never with shell redirections, here-docs, or chained commands.

## Coding Rules

- For larger or unclear tasks, start with a planning phase and clarify the essential open questions with the user before implementing.
  Implement small, unambiguous tasks directly and state the assumptions you made.
- Follow the Angular, TypeScript, and project patterns already in use.
  Keep the existing choice between standalone components and NgModules and the existing state management approach.
- Prefer readable, typed, and maintainable code.
  Use a concrete type instead of `any` whenever one can be determined.
- Keep components, services, and functions focused on their task.
  Introduce a general abstraction only when it has a clear benefit for the concrete change.
- Reuse the shared components, services, design tokens, styles, translations, and error handling the project provides.
- For UI changes, consider accessibility, keyboard operation, understandable labels, and loading, empty, and error states.
  Keep the existing responsive behavior.
- Change only files the task needs.
  Large-scale formatting or refactoring belongs to its own task.
- Change the source or generator of a generated file, not the generated file itself.
- Ask before adding a dependency, changing a public interface, or changing security or authentication logic.
- Keep credentials, tokens, and other confidential values out of code, tests, documentation, and logs.
- Keep existing tests intact: fix the cause of a failing check instead of removing, skipping, or weakening a test.
- Write texts and comments without em dashes.
- Skills for special tasks are listed in [`CLAUDE.md`](../CLAUDE.md) and [`.github/copilot-instructions.md`](../.github/copilot-instructions.md).

## Tests to Write

Every feature and every bug fix comes with all three kinds of tests:

| Test                       | Where                                                              | Patterns                                                                     | Runs                                                       |
| -------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Unit tests (Jest)          | `*.spec.ts` next to the changed file                               | [testing patterns](../.github/instructions/testing-patterns.instructions.md) | locally, as part of every check                            |
| Browser test steps         | [`scripts/browser-test.mjs`](../scripts/browser-test.mjs)          | [browser tests](./testing/browser-tests.md)                                  | locally, after every change that affects the UI            |
| End-to-end tests (Cypress) | `e2e/cypress/e2e/specs/`, page objects in `e2e/cypress/e2e/pages/` | [Cypress patterns](../.github/instructions/cypress-patterns.instructions.md) | in the CI pipeline only, or on the user's explicit request |

- Extend an existing Cypress spec of the affected flow before creating a new one.
  For a bug fix, cover the fixed behavior so that it cannot return unnoticed.
- Cypress tests are written during development, but not run locally: neither at commit nor as part of the verification workflow below.
  The CI pipeline (`.github/workflows/integration.yml`, job `Cypress`) runs them.
  Run them locally only when the user explicitly asks for it.
- When the e2e dependencies are installed (`e2e/node_modules`), type check new or changed Cypress specs with `npm run build` in `e2e/`; this compiles them without running them.

## Mandatory Verification Workflow

### 1. Determine the Existing Checks

- Read the available scripts and configurations.
  Derive the intended commands for formatting, linting, type checking, unit tests, build, and end-to-end tests from them.
  Consider the CI configuration and project instructions.
  Use the package manager proven by the lock file and project configuration.
- Where available, run suitable checks before or during the work to detect already existing errors.
  Keep such baseline errors clearly apart from errors caused by your change.

### 2. Check the Change

After the implementation, run all checks that are relevant for the change and available in the project:

- formatting or format check
- linting
- type checking, if it is a separate step
- matching unit and integration tests
- browser test (`scripts/browser-test.mjs`), when the change affects the UI
- build, in particular the production build intended for the project

Cypress end-to-end tests are excluded here: they run in the CI pipeline or on explicit request (see [Tests to Write](#tests-to-write)).

Prefer the documented project commands.
When a check fails, report it; replace it with a different check only with the user's consent.

### 3. Evaluate the Result

- Report a change as checked or completed only when all checks required for it have passed.
- When a check fails, investigate and fix the cause, as far as this is safely possible within the task.
- When a check cannot run because of the environment, missing dependencies, missing credentials, or an already existing error, say so explicitly.
- Report a check as passed only after you actually ran it and read its result.
- Report the commands actually run and their results, not that something "should work".

## Checking the Application in the Browser

When the change affects the behavior or appearance of the application:

- Determine from the project instructions and configuration how the application is started locally and, if needed, operated with test data or a test environment (see [test environments](./testing/test-environments.md)).
- Start it with the existing development or test command.
  Use the local address printed by the process and check that the start was successful.
- Use the browser automation set up in the project (see [browser tests](./testing/browser-tests.md)) or a browser function actually available in the current environment.
  Check the affected flow and the relevant states, in particular loading, success, empty, and error states.
- For UI changes, also check the browser console, failed network requests, keyboard operation, and a narrow and a wide viewport layout where possible.
- Use test accounts and test data only; production accounts or production data require explicit authorization and a safe configuration.
- When no browser control is available, run the available automated tests and say explicitly that no manual or automated browser check took place.
  State the local address and the steps for a manual check, as far as the start process reliably reveals them.
  Automated tests alone do not prove that you looked at the application in the browser.

## Final Report

At the end, report briefly and concretely:

- which areas or files were changed
- which format, lint, type, test, and build checks were actually run and whether they passed
- whether the application was actually checked in the browser and which flows were checked (e.g. "Browser 12/12")
- which Cypress specs were written or changed, marked as "not run locally, runs in the CI pipeline" unless the user asked for a local run
- which checks could not be run and why
- known limitations or remaining errors
- the path of the session file in the knowledge base

Report full success only when every required check has run and passed.
