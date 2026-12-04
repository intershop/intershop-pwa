# Test Environments

## Local Configuration: `environment.development.ts`

Backend addresses and other settings for test systems (e.g. a test ICM or a SPARQUE test system) belong in `src/environments/environment.development.ts`, not in the versioned environment files.

- The file is not versioned (`.gitignore`) and survives `npm run clean`.
- It exports `overrides: Partial<Environment>`.
  The theme environments (e.g. `environment.b2b.ts`, `environment.b2c.ts`) mix them in last with `...overrides`, so they override the values there.
- Details: [Guide - Development Environment](../../docs/guides/development.md).

## Rules for the AI Agent

- Before running tests against a backend, check which `icmBaseURL` is active and ask the user when it is unclear which system to use.
  The project's binding test system is recorded in the [knowledge base](../knowledge-base/README.md) (`decisions.md`), without credentials.
- Change or add test system values (ICM URL, channel, SPARQUE URLs, back office access) only in `environment.development.ts`.
- Ask before changing `environment.development.ts`: it is the user's personal configuration.
- Keep the content of the file out of reports, logs, commits, and documentation, and never output credentials.
- Use a production system only on explicit instruction.

## Test Users

Credentials of test users (`login`, `password`, `organization`) belong in an unversioned file, e.g. `src/environments/browser-test-user.ts` (add it to `.gitignore` in the project).
A login step of the browser test reads them from there and never writes the values into the report.

## Theme Variants

The build swaps in theme-specific overrides of a file (e.g. `my.component.b2c.html` or `my.component.all.html` next to `my.component.html`, see [Guide - Customizations - Theme-Specific Overrides](../../docs/guides/customizations.md#theme-specific-overrides)).

- Check whether a change in a base file also needs a change in the overrides used by the project's themes.
- Jest only sees the base file, so green specs do not prove the active variant: only `npm run build` checks it.
