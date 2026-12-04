// Browser smoke test of the SSR build with Google Chrome (headless) via the DevTools protocol, no additional packages.
//
// prerequisites: 'npm run build' (dist/server/main.js), Google Chrome, Node 22 or newer,
//                access to the backends configured in the active environment (e.g. environment.development.ts)
// usage:         node scripts/browser-test.mjs
// result:        screenshots and report.json in dist/browser-test (not versioned),
//                exit code 1 if a step failed or console errors, exceptions, failed requests or SSR errors occurred
//
// The example steps only read data, they create nothing in the ICM or SPARQUE.
// Documentation for AI agents and developers: docs-ai/testing/browser-tests.md
/* global WebSocket */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// project values (see docs-ai/testing/browser-tests.md)
const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(projectDir, 'dist', 'browser-test');
const SERVER_COMMAND = 'node';
const SERVER_ARGS = ['dist/server/main.js'];
const PORT = 4321;
const DEBUG_PORT = 9333;
const BASE = `http://localhost:${PORT}`;
const READY_PATH = '/loading';
const BACKEND_PATTERN = /sparque\.ai|INTERSHOP\/rest/;
const PROFILE_PREFIX = 'pwa-browser-test-';

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
// the Chrome profile is kept outside of dist, its socket links would break the cleanup of 'npm run build'
readdirSync(tmpdir())
  .filter(name => name.startsWith(PROFILE_PREFIX))
  .forEach(name => rmSync(join(tmpdir(), name), { recursive: true, force: true }));
const profileDir = mkdtempSync(join(tmpdir(), PROFILE_PREFIX));

const report = {
  steps: [],
  consoleErrors: [],
  exceptions: [],
  failedRequests: [],
  // errors that a step provokes on purpose, they do not fail the test
  expectedFailedRequests: [],
  // 'ERROR' lines of the SSR server (e.g. exceptions during server side rendering)
  serverErrors: [],
  backendRequests: [],
};
// errors provoked on purpose: { step, status, url } (all optional, only add them for a specific step)
const EXPECTED_FAILURES = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const log = (step, data) => {
  report.steps.push({ step, ...data });
  // a step only passes with ok === true (an undefined result of a check fails)
  console.log(`${data.ok !== true ? 'FAIL' : 'ok  '} ${step}`, JSON.stringify(data));
};

async function waitForHttp(url, tries = 120) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // not yet available
    }
    await sleep(500);
  }
  throw new Error(`timeout waiting for ${url}`);
}

let currentStep = 'start';
const server = spawn(SERVER_COMMAND, SERVER_ARGS, {
  cwd: projectDir,
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'ignore', 'pipe'],
});
// the SSR server writes errors to stderr, they are shown and fail the test
let serverRest = '';
server.stderr.on('data', data => {
  process.stderr.write(data);
  const lines = (serverRest + data).split('\n');
  serverRest = lines.pop();
  lines
    .filter(line => /\bERROR\b/.test(line))
    .forEach(line => report.serverErrors.push({ page: currentStep, text: line.slice(0, 500) }));
});
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    // no keyring prompt (GNOME Keyring, KWallet) for the password store
    '--password-store=basic',
    '--disable-dev-shm-usage',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1280,900',
    'about:blank',
  ],
  // own process group, so that the Chrome helper processes can be terminated together with Chrome
  { stdio: ['ignore', 'ignore', 'pipe'], detached: true }
);
// last Chrome messages for the diagnosis of a failing start
let chromeOutput = '';
chrome.stderr.on('data', data => (chromeOutput = (chromeOutput + data).slice(-3000)));

let ws;
try {
  await waitForHttp(`${BASE}${READY_PATH}`);
  const targets = await (await waitForHttp(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find(t => t.type === 'page');
  // global WebSocket client of Node.js (since Node 22)
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve));

  let id = 0;
  const pending = new Map();
  const listeners = [];
  const inflight = new Set();
  const requestUrls = new Map();
  ws.addEventListener('message', event => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method) {
      listeners.forEach(l => l(msg));
    }
  });
  const send = (method, params = {}) =>
    new Promise(resolve => {
      const msgId = ++id;
      pending.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });

  listeners.push(msg => {
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      report.consoleErrors.push({
        page: currentStep,
        type: msg.params.type,
        text: msg.params.args
          .map(a => a.value ?? a.description)
          .join(' ')
          .slice(0, 500),
      });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      report.exceptions.push(msg.params.exceptionDetails.exception?.description?.slice(0, 500));
    }
    if (msg.method === 'Network.requestWillBeSent') {
      inflight.add(msg.params.requestId);
      requestUrls.set(msg.params.requestId, msg.params.request.url.replace(/\?.*$/, '').slice(0, 160));
      const url = msg.params.request.url;
      if (BACKEND_PATTERN.test(url)) {
        report.backendRequests.push({
          page: currentStep,
          method: msg.params.request.method,
          url: url
            .replace(/\?.*$/, '')
            .replace(/^.*\/INTERSHOP\/rest\/WFS\/[^/]+\//, 'ICM ')
            .slice(0, 140),
        });
      }
    }
    if (msg.method === 'Network.loadingFinished') inflight.delete(msg.params.requestId);
    if (msg.method === 'Network.loadingFailed') {
      inflight.delete(msg.params.requestId);
      const expected = EXPECTED_FAILURES.some(failure => !failure.status && failure.step === currentStep);
      (expected ? report.expectedFailedRequests : report.failedRequests).push({
        page: currentStep,
        error: msg.params.errorText,
        url: requestUrls.get(msg.params.requestId),
      });
    }
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      const status = msg.params.response.status;
      const url = msg.params.response.url.replace(/\?.*$/, '');
      const expected = EXPECTED_FAILURES.some(
        failure =>
          (!failure.status || failure.status === status) &&
          (!failure.step || failure.step === currentStep) &&
          (!failure.url || failure.url.test(url))
      );
      (expected ? report.expectedFailedRequests : report.failedRequests).push({
        page: currentStep,
        status,
        url: url.slice(0, 160),
      });
    }
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  const evaluate = async expression => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result?.result?.value;
  };
  const idle = async (quietMs = 800, maxMs = 15000) => {
    const start = Date.now();
    let quietSince = Date.now();
    while (Date.now() - start < maxMs) {
      if (inflight.size) quietSince = Date.now();
      if (Date.now() - quietSince >= quietMs) return;
      await sleep(100);
    }
  };
  const screenshot = async name => {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(outDir, `${name}.png`), Buffer.from(res.result.data, 'base64'));
  };
  const navigate = async (step, url) => {
    currentStep = step;
    await send('Page.navigate', { url });
    await sleep(500);
    await idle();
  };
  const count = selector => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
  const texts = selector =>
    evaluate(
      `[...document.querySelectorAll(${JSON.stringify(selector)})].map(e => e.textContent.replace(/\\s+/g, ' ').trim())`
    );
  const waitFor = async (selector, timeout = 8000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await count(selector)) return true;
      await sleep(200);
    }
    return false;
  };
  // a step that cannot continue stops the run with a clear message instead of a TypeError
  class StepAbort extends Error {}
  const ensure = (condition, message) => {
    if (!condition) throw new StepAbort(message);
  };

  // Example steps of the standard PWA. Add project flows as further steps, only with selectors that occur in src/
  // (including the theme overrides of the active configuration).

  // 1. home page with the rendered main navigation (header-navigation.component.html)
  const navigationLinks = '.main-navigation-list > li > a.main-navigation-link';
  await navigate('home', `${BASE}/home`);
  const navigationFound = await waitFor(navigationLinks, 15000);
  await screenshot('01-home');
  log('home', {
    ok: navigationFound,
    navigation: await texts(navigationLinks),
    h1: await texts('h1'),
    backendRequests: report.backendRequests.filter(r => r.page === 'home').length,
  });
  ensure(navigationFound, `no main navigation (${navigationLinks}) on the home page`);

  // 2. server side rendering of the home page (without JavaScript in the browser)
  currentStep = 'ssr';
  const ssrResponse = await fetch(`${BASE}/home`);
  const ssrHtml = await ssrResponse.text();
  log('ssr /home', {
    ok: ssrResponse.status === 200 && ssrHtml.includes('main-navigation-list'),
    status: ssrResponse.status,
    navigationRendered: ssrHtml.includes('main-navigation-list'),
    serverErrorsSoFar: report.serverErrors.length,
  });

  // 3. narrow viewport (phone) without horizontal scrolling
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await navigate('narrow', `${BASE}/home`);
  await screenshot('02-narrow-home');
  const width = await evaluate(
    `({ scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth })`
  );
  log('narrow viewport /home', {
    ok: !!width && width.scroll <= width.viewport,
    ...width,
  });
  await send('Emulation.clearDeviceMetricsOverride');
} catch (error) {
  log(error?.constructor?.name === 'StepAbort' ? `aborted in step '${currentStep}'` : 'script error', {
    ok: false,
    error: String(error?.stack ?? error),
    chrome: chromeOutput.split('\n').slice(-15),
  });
} finally {
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, undefined, 2));
  const passed = report.steps.filter(step => step.ok === true).length;
  console.log(
    `\nsteps: ${passed}/${report.steps.length}, console errors/warnings: ${report.consoleErrors.length}, exceptions: ${report.exceptions.length}, failed requests: ${report.failedRequests.length}, server errors: ${report.serverErrors.length}`
  );
  console.log(`report: ${join(outDir, 'report.json')}`);
  ws?.close();
  server.kill();
  if (chrome.exitCode === null) {
    const exited = new Promise(resolve => chrome.once('exit', resolve));
    process.kill(-chrome.pid, 'SIGTERM');
    await Promise.race([exited, sleep(5000)]);
  }
  try {
    // Chrome helper processes may still write into the profile shortly after the main process exited
    rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (error) {
    console.warn(`could not remove the Chrome profile ${profileDir}: ${error.message}`);
  }
  const failed =
    report.steps.some(step => step.ok !== true) ||
    report.consoleErrors.length + report.exceptions.length + report.failedRequests.length + report.serverErrors.length >
      0;
  process.exit(failed ? 1 : 0);
}
