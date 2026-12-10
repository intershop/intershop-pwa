---
applyTo: 'e2e/**/*.ts'
---

## Cypress Patterns

Write a Cypress test for every feature and bug fix, in addition to unit tests and browser test steps (see [Tests to Write](../../docs-ai/working-rules.md#tests-to-write)).
The rules for when and what to test are in the [Cypress guide](../../docs/guides/testing-cypress.md); apply them to every spec you write.

- Specs live in `e2e/cypress/e2e/specs/<area>/` and are named `<feature>.<theme>.e2e-spec.ts`, where `<theme>` is `b2b` or `b2c`: the CI pipeline selects the specs per theme by this name.
- Page objects live in `e2e/cypress/e2e/pages/`; extend the existing page object of a page before creating a new one.
  Keep HTML selectors in page objects, and let every user action appear as one line in the spec.
- Cover the happy path and smoke cases; edge cases belong in unit tests.
- Keep each spec independent: create its own user and data, preferably through the REST API helpers in `e2e/cypress/e2e/framework/` (e.g. `createUserViaREST`) instead of the UI.
- Run Cypress only in the CI pipeline or on the user's explicit request.
  Locally, type check the specs with `npm run build` in `e2e/` when the e2e dependencies are installed.
