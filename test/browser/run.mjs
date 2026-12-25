#!/usr/bin/env node
// Direct Playwright browser runner for nav-router.
// Bundles test/browser/core.spec.js with real production or development export conditions,
// serves it over local HTTP, and executes every test in an isolated BrowserContext across
// Chromium, Firefox, and WebKit with bounded concurrency.
//
// Usage:
//   node test/browser/run.mjs [--browsers chromium,firefox,webkit] [--only <substring>] [--dev]
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index < 0 ? fallback : process.argv[index + 1];
};
const browsers = arg('browsers', 'chromium').split(',').filter(Boolean);
const only = arg('only', '');
const dev = process.argv.includes('--dev');
const concurrency = 4;

const entry = resolve(root, 'test/browser/core.spec.js');

// Bundle once for the requested mode, plus verify production strip whenever running production
const result = await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
  minify: !dev,
  conditions: [dev ? 'development' : 'production', 'browser'],
  define: {
    'process.env.NODE_ENV': dev ? '"development"' : '"production"',
  },
  plugins: [{
    name: 'workspace-nav-router',
    setup(plugin) {
      plugin.onResolve({ filter: /^nav-router$/ }, () => ({
        path: resolve(root, dev ? 'src/development/index.js' : 'src/index.js'),
      }));
      plugin.onResolve({ filter: /^nav-router\/reactive$/ }, () => ({
        path: resolve(root, dev ? 'src/development/reactive.js' : 'src/reactive-router.js'),
      }));
      plugin.onResolve({ filter: /^nav-router\/internal\/(.*)$/ }, (args) => ({
        path: resolve(root, `src/internal-helpers/${args.path.slice('nav-router/internal/'.length)}.js`),
      }));
      plugin.onResolve({ filter: /^@nav-router\/plugins\/(.*)$/ }, (args) => ({
        path: resolve(root, `packages/plugins/src/${args.path.slice('@nav-router/plugins/'.length)}.js`),
      }));
    },
  }],
});

const bundleCode = result.outputFiles[0].text;
const hasDevProse = /\[nav-router\]|belongs inside `statusViews`|was called before a router started/.test(bundleCode);
if (!dev && hasDevProse) {
  console.error('FAIL production bundle contains development advice prose');
  process.exit(1);
}

const server = createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1');
  if (pathname === '/spec.js') {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
    res.end(bundleCode);
    return;
  }
  if (pathname === '/download.txt') {
    res.writeHead(200, {
      'content-type': 'text/plain',
      'content-disposition': 'attachment; filename="download.txt"',
    });
    res.end('ok');
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(
    '<!doctype html><html><head><title>doc</title></head><body><div id="app"></div><script type="module" src="/spec.js"></script></body></html>',
  );
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

// Discover test names from Chromium (or first requested browser)
let totalFailed = 0;

for (const browserName of browsers) {
  const browser = await playwright[browserName].launch();
  const listPage = await browser.newPage();
  await listPage.goto(baseUrl);
  await listPage.waitForFunction(() => Array.isArray(window.__specs));
  const allNames = await listPage.evaluate(() => window.__specs.map((spec) => spec.name));
  await listPage.close();

  const selected = only
    ? allNames.filter((name) => name.toLowerCase().includes(only.toLowerCase()))
    : allNames;

  const outcomes = new Array(selected.length);
  let cursor = 0;

  const worker = async () => {
    while (cursor < selected.length) {
      const index = cursor++;
      const name = selected[index];
      const context = await browser.newContext({ acceptDownloads: true });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));

      try {
        await page.goto(baseUrl);
        await page.waitForFunction(() => typeof window.__runSpec === 'function');
        const specResult = await page.evaluate(
          ({ specName, isDev }) => window.__runSpec(specName, { dev: isDev }),
          { specName: name, isDev: dev },
        );

        // Optional Playwright-driven host steps (real clicks, full reloads, popups)
        if (specResult?.hostAction === 'linkClicks') {
          await runLinkClickHostAssertions(page, baseUrl);
        }

        if (pageErrors.length) {
          throw new Error(`uncaught pageerror: ${pageErrors.join('; ')}`);
        }
        outcomes[index] = { status: 'pass', name };
      }
      catch (error) {
        totalFailed++;
        outcomes[index] = { status: 'FAIL', name, error: error.message.split('\n')[0] };
      }
      finally {
        await context.close();
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, selected.length) }, worker));
  await browser.close();

  const passed = outcomes.filter((item) => item.status === 'pass').length;
  console.log(`\nbrowser (${browserName}${dev ? ', dev' : ''}): ${passed} of ${outcomes.length}`);
  for (const outcome of outcomes) {
    if (outcome.status === 'FAIL') {
      console.log(`  FAIL  ${outcome.name}\n        ${outcome.error}`);
    }
    else {
      console.log(`  pass  ${outcome.name}`);
    }
  }
}

server.close();
process.exit(totalFailed ? 1 : 0);

async function runLinkClickHostAssertions(page, originUrl) {
  const eq = (actual, expected, label) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
    }
  };
  const settle = async () => {
    await page.waitForTimeout(30);
    await page.waitForFunction(() => !window.__app?.pending, null, { timeout: 8000 });
    await page.waitForTimeout(30);
  };
  const clickSelector = async (id) => {
    const box = await page.evaluate((targetId) => {
      const find = (root) => {
        const direct = root.getElementById?.(targetId) ?? root.querySelector?.(`#${targetId}`);
        if (direct) {
          return direct;
        }
        for (const el of root.querySelectorAll?.('*') ?? []) {
          if (el.shadowRoot) {
            const nested = find(el.shadowRoot);
            if (nested) {
              return nested;
            }
          }
        }
        return null;
      };
      const el = find(document);
      if (!el) {
        return null;
      }
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }, id);
    if (!box) {
      throw new Error(`element #${id} not found`);
    }
    await page.mouse.click(box.x, box.y);
  };

  await page.evaluate(() => {
    window.__sameDoc = 1;
  });

  // Light DOM link + nested span
  await clickSelector('lk-a-span');
  await settle();
  eq(
    await page.evaluate(() => [window.__sameDoc === 1, location.pathname, document.getElementById('v')?.textContent]),
    [true, '/a', 'a'],
    'light nested span link',
  );

  // Shadow DOM link + nested span
  await clickSelector('sh-b-span');
  await settle();
  eq(
    await page.evaluate(() => [window.__sameDoc === 1, location.pathname, document.getElementById('v')?.textContent]),
    [true, '/b', 'b'],
    'shadow nested span link',
  );

  // target="_blank" opens a popup without navigating current page
  const [popup] = await Promise.all([page.waitForEvent('popup'), clickSelector('lk-blank')]);
  await popup.close();
  eq(await page.evaluate(() => location.pathname), '/b', 'target="_blank" kept current page');

  // rel="external" leaves SPA for a full document reload
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), clickSelector('lk-ext')]);
  eq(
    await page.evaluate(() => [window.__sameDoc === undefined, location.pathname]),
    [true, '/a'],
    'rel="external" did full reload',
  );

  // Return to originUrl cleanly
  await page.goto(originUrl);
}
