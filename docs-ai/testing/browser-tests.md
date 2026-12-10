# Graphical Browser Tests by the AI Agent

The AI agent runs a graphical browser test itself after changes.
The Node script [`scripts/browser-test.mjs`](../../scripts/browser-test.mjs) controls Google Chrome headless via the Chrome DevTools Protocol (CDP), without additional npm packages (no Playwright, no Puppeteer).
It starts the SSR build, runs the test steps, writes screenshots and a `report.json`, and fails on errors.

## Binding Rule for the AI Agent

After every change that affects the behavior or appearance of the application:

1. Run the build intended for the project (command see "Project Values").
2. Run the browser test with **exactly** this command, without `cd`, redirection, pipe, or chaining:

   ```bash
   node scripts/browser-test.mjs
   ```

   Only this exact form matches the permission granted in the tool's allowlist (see "Setup").
   Inside a sandbox Chrome usually does not start.

3. Evaluate the result: exit code, console output (`ok` / `FAIL` per step), `dist/browser-test/report.json`, and the screenshots `dist/browser-test/*.png` (read them with the file tool, images are shown).
4. On errors, investigate and fix the cause, then repeat build and browser test.
5. Add new or changed flows as separate steps in `scripts/browser-test.mjs`.
   Keep existing steps intact: never remove, skip, or weaken a step to make the test green.
   Errors provoked on purpose (e.g. an invalid input with 422) go into `EXPECTED_FAILURES`, with step, status, and if possible URL.
6. In the final report, state the executed commands, the number of passed steps (e.g. "Browser 3/3"), console errors, exceptions, failed requests, and which screenshots were viewed.

When the test cannot run (Chrome missing, backend or VPN not reachable, build fails), report that explicitly.
Report the application as checked in the browser only after the test actually ran and its result was read.

## What the Test Checks

A run fails (exit code 1) when at least one of the following applies:

- a step does not report `ok: true` (an `undefined` result counts as failure)
- `console.error` or `console.warn` in the browser
- an uncaught exception in the browser
- a request with status >= 400 or an aborted request that is not listed in `EXPECTED_FAILURES`
- an `ERROR` line in the log of the SSR server (e.g. an exception during server-side rendering), listed in the report under `serverErrors`
- an error in the script itself (e.g. timeout at server start); when a step cannot continue, the run stops with `aborted in step '<step>'` and a clear message

Typical steps: load a page, count elements, click, type text, wait for selectors, screenshots, narrow viewport (`Emulation.setDeviceMetricsOverride`), keyboard operation, check the SSR response via `fetch` (status, content, exactly one `h1`).

## Project Values

The values are constants at the top of `scripts/browser-test.mjs`.
Adapt them in a customer project and document the project's values in this table.

| Value               | Meaning                                                   | Standard PWA                           |
| ------------------- | --------------------------------------------------------- | -------------------------------------- |
| Build command       | before every run                                          | `npm run build`                        |
| Server start        | `SERVER_COMMAND` / `SERVER_ARGS`                          | `node dist/server/main.js`             |
| Port                | `PORT`, must not collide with `ng serve` (4200)           | `4321`                                 |
| Readiness URL       | `READY_PATH`, answers with 200 as soon as the server runs | `/loading`                             |
| Backend requests    | `BACKEND_PATTERN`, logged per step in the report          | `/sparque\.ai\|INTERSHOP\/rest/`       |
| Test data / backend | which backend, VPN needed?                                | `icmBaseURL` of the active environment |
| Side effects        | what does a run create, and does it clean up?             | none, the test only reads              |

## Current Steps

The standard PWA ships three example steps:

1. `home`: home page with a rendered main navigation (`.main-navigation-list`)
2. `ssr /home`: response of the SSR server with status 200 and the rendered navigation list
3. `narrow viewport /home`: 390 px width without horizontal scrolling

Use only selectors in new steps that actually occur in the source code (`src/`, including the active theme variant, e.g. `*.b2c.html`).

Use test accounts and test data only.
When a run creates data (orders, users), give it a unique prefix (e.g. `browsertest-`) and clean it up at the end, as far as the API allows.
Test user credentials go into an unversioned file and never into the report.

## Setup

- Google Chrome (`google-chrome` in the `PATH`) and Node.js 22 or newer (global `WebSocket` client).
- Results are written to `dist/browser-test/` (not versioned, recreated on every run).
- Allow the exact command `node scripts/browser-test.mjs` in the permission allowlist of the tool you use, so that it runs outside the sandbox.
- In WSL, Chrome runs headless; no X server is needed.

## Flow Overview

```text
change -> build -> node scripts/browser-test.mjs -> exit code 0?
                              |                      |
                              |                      +-- no: read report.json and screenshots, fix cause, repeat
                              +-- view screenshots of the affected pages
-> final report with "Browser x/x" and the results read
```
