// measures production minified, gzip, and Brotli-11 sizes for nav-router core, headless Router,
// ReactiveRouter, each plugin delta, all plugins, and framework integrations

import { build } from 'esbuild';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// compile Svelte 5 .svelte and .svelte.js modules when measuring @nav-router/svelte
function sveltePlugin() {
  let compiler;
  return {
    name: 'svelte',
    setup(build) {
      build.onLoad({ filter: /\.svelte(\.js)?$/ }, async ({ path }) => {
        compiler ??= await import('svelte/compiler');
        const source = readFileSync(path, 'utf8');
        const { js } = path.endsWith('.svelte.js')
          ? compiler.compileModule(source, { filename: path, generate: 'client' })
          : compiler.compile(source, { filename: path, generate: 'client', runes: true });
        return { contents: js.code, loader: 'js' };
      });
    },
  };
}

// pass explicit resolveDir when imported by Astro's bundled build pipeline
export async function measure(contents, resolveDir = root, { dev = false, map = false, external = [] } = {}) {
  const result = await build({
    bundle: true,
    minify: true,
    format: 'esm',
    write: false,
    logLevel: 'silent',
    metafile: true,
    absWorkingDir: resolveDir,
    external,
    plugins: [sveltePlugin()],
    conditions: dev ? ['development', 'browser'] : ['production', 'browser'],
    // NODE_ENV + export conditions must select dev messages in dev and strip them in prod (never define __DEV__)
    define: {
      'process.env.NODE_ENV': dev ? '"development"' : '"production"',
    },
    // external sourcemaps keep the emitted JS bundle identical to a build without sourcemaps
    ...(map ? { sourcemap: 'external', outfile: resolve(resolveDir, 'bundle.js') } : {}),
    stdin: { contents, resolveDir },
  });
  const output = (suffix) => result.outputFiles.find((file) => file.path.endsWith(suffix));
  const bundle = map ? output('.js') : result.outputFiles[0];
  const raw = bundle.contents;
  const br = brotliCompressSync(raw, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  });
  // per-file minified byte attribution excluding the synthetic <stdin> entry snippet
  const [, { inputs }] = Object.entries(result.metafile.outputs).find(([file]) => !file.endsWith('.map'));
  delete inputs['<stdin>'];
  return {
    min: raw.length,
    gz: gzipSync(raw, { level: 9 }).length,
    br: br.length,
    text: bundle.text,
    inputs: Object.fromEntries(Object.entries(inputs).map(([file, { bytesInOutput }]) => [file, bytesInOutput])),
    map: map ? JSON.parse(output('.js.map').text) : null,
  };
}

export const routerEntryWith = (plugins = []) =>
  [
    `import { router } from 'nav-router';`,
    ...plugins.map((name) => `import '@nav-router/plugins/${name}';`),
    `console.log(router);`,
  ].join('\n');

export const pluginNames = (resolveDir = root) => {
  const dir = resolve(resolveDir, 'packages/plugins/src');
  if (!existsSync(dir)) { return []; }
  return readdirSync(dir)
    .filter((file) => file.endsWith('.js'))
    .map((file) => file.replace(/\.js$/, ''))
    .sort();
};

export const integrationSpecs = (resolveDir = root) => {
  const dir = resolve(resolveDir, 'integrations');
  if (!existsSync(dir)) { return []; }
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(dir, entry.name, 'package.json')))
    .map((entry) => {
      const pkg = JSON.parse(readFileSync(resolve(dir, entry.name, 'package.json'), 'utf8'));
      // externalize the framework and its subpaths (e.g. react-dom/client, solid-js/web)
      const peers = Object.keys(pkg.peerDependencies ?? {}).filter((name) => name !== 'nav-router');
      const external = [...peers, ...peers.map((name) => `${name}/*`)];
      return { name: entry.name, pkgName: pkg.name, external };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

const CORE = 'core';
const ALL_PLUGINS = 'core + plugins';

// shared target list printed by `npm run size`, checked by budget.js, and rendered by reporter.js
// headline    import { router } — used for the size ceiling and headline PR delta
// package     an entry an app imports on its own, listed on a pull request when its minified size changes
// diagnostic  reference row shown in All bundles without failing budget checks
// plugin      marginal bytes added when importing one plugin alongside core
// overhead    dev-only diagnostic bytes stripped in production builds
export const rowsFrom = (plugins, integrations = []) => [
  { label: CORE, part: 'headline', entry: routerEntryWith() },
  // weighed by what it adds beside core, as a plugin is: ReactiveRouter extends Router, so alone it would weigh core again
  {
    label: 'nav-router/reactive',
    part: 'package',
    entry: `${routerEntryWith()}\nimport { ReactiveRouter } from 'nav-router/reactive'; console.log(ReactiveRouter);`,
    beside: CORE,
  },
  // what an app on that framework loads beside core, nav-router/reactive included where the integration is built on it
  ...integrations.map(({ pkgName, external }) => ({
    label: pkgName,
    part: 'package',
    entry:
      `import { createRouter, NavLink, RouterView } from '${pkgName}'; console.log(createRouter, NavLink, RouterView);`,
    beside: CORE,
    external,
  })),
  ...plugins.map((name) => ({
    label: `plugins/${name}`,
    part: 'plugin',
    entry: routerEntryWith([name]),
    beside: CORE,
  })),
  {
    label: 'core + helpers',
    part: 'package',
    entry: `import * as core from 'nav-router'; console.log(core);`,
  },
  ...(plugins.length ? [{ label: ALL_PLUGINS, part: 'diagnostic', entry: routerEntryWith(plugins) }] : []),
  {
    label: 'nav-router/hydrate',
    part: 'package',
    entry: `import { hydrate } from 'nav-router/hydrate'; console.log(hydrate);`,
  },
  {
    label: '@nav-router/polyfill/sync',
    part: 'package',
    entry: `import * as polyfill from '@nav-router/polyfill/sync'; console.log(polyfill);`,
  },
  {
    label: 'dev-mode overhead (development vs production)',
    part: 'overhead',
    entry: routerEntryWith(plugins),
    dev: true,
    minus: plugins.length ? ALL_PLUGINS : CORE,
  },
];

function firstLine(error) {
  const first = error?.errors?.[0];
  if (first) { return `${first.location ? `${first.location.file}:${first.location.line}: ` : ''}${first.text}`; }
  return String(error?.message ?? error).split('\n')[0];
}

// builds every target for `dir`, recording per-target build errors so remaining targets still measure
export async function measureRows(dir = root) {
  const builds = {};
  const rows = [];
  for (
    const { label, part, entry, beside, minus, dev, external } of rowsFrom(pluginNames(dir), integrationSpecs(dir))
  ) {
    const row = { label, part, entry, ...(beside ? { beside } : {}) };
    try {
      const apart = builds[beside ?? minus];
      if ((beside || minus) && !apart) { throw new Error(`${beside ?? minus} did not build`); }
      const built = await measure(entry, dir, { dev, map: part === 'headline' || part === 'plugin', external });
      // un-installed git worktrees resolve workspace packages to the parent checkout's node_modules
      const outside = Object.keys(built.inputs).find((file) => file.startsWith('..'));
      if (outside) { throw new Error(`import resolved outside ${dir} (${outside}). Run npm install in ${dir}`); }
      builds[label] = built;
      const less = (key) => built[key] - (apart ? apart[key] : 0);
      row.sizes = { min: less('min'), gz: less('gz'), br: less('br') };
      if (beside) {
        row.inputs = Object.fromEntries(
          Object.entries(built.inputs)
            .map(([file, bytes]) => [file, bytes - (apart.inputs[file] ?? 0)])
            .filter(([file, bytes]) => bytes !== 0 || !(file in apart.inputs)),
        );
      }
      else if (!minus) { row.inputs = built.inputs; }
    }
    catch (error) {
      row.error = firstLine(error);
    }
    rows.push(row);
  }
  return { rows, builds };
}

export function printRows(rows) {
  const kb = (bytes, sign = '') => `${sign}${(bytes / 1000).toFixed(2)} kB`;
  console.log('\nTarget'.padEnd(32) + 'Minified'.padStart(12) + 'Brotli (q11)'.padStart(15));
  console.log('-'.repeat(59));
  for (const { label, beside, sizes, error } of rows.filter((row) => row.part !== 'overhead')) {
    const adds = Boolean(beside);
    const name = adds ? `  + ${label}` : label;
    if (error) {
      console.log(name.padEnd(31) + 'did not build'.padStart(28));
      continue;
    }
    console.log(
      name.padEnd(31) + kb(sizes.min, adds ? '+' : '').padStart(12) + kb(sizes.br, adds ? '+' : '').padStart(15),
    );
  }
  console.log('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  printRows((await measureRows()).rows);
}
