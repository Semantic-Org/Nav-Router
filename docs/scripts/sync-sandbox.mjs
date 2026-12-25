// copies playground worker assets, nav-router + framework integrations, vendor runtimes, lazy browser
// SFC/JSX compilers, and virtual /node_modules TypeScript declarations into public/ so browser sandboxes
// resolve imports and hover/autocomplete intelligence statically with zero external CDN fetches
import { build } from 'esbuild';
import { existsSync, promises as fs } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const docsRoot = resolve(here, '..');
const pub = resolve(docsRoot, 'public');
const NAV_ROUTER = [resolve(here, '../..'), resolve(here, '../../../nav-router')]
  .find((dir) => existsSync(resolve(dir, 'src/index.js')));
const nodePaths = [resolve(docsRoot, 'node_modules'), resolve(NAV_ROUTER, 'node_modules')];
const findPkgDir = (pkg) =>
  nodePaths.map((base) => resolve(base, pkg)).find((dir) => existsSync(resolve(dir, 'package.json')))
    ?? resolve(NAV_ROUTER, 'node_modules', pkg);

const copy = async (from, to) => {
  await fs.rm(to, { recursive: true, force: true });
  await fs.cp(from, to, {
    recursive: true,
    filter: (src) => !src.slice(from.length).split(sep).includes('node_modules'),
  });
  console.log(`[site] ${from} → ${to}`);
};

const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));

// strips types@<... fallback conditions so TypeScript 6.0.3 in the playground worker always loads
// strict full declarations with @see docs links rather than loose fallback files
const stripLooseExports = (exportsMap) => {
  if (!exportsMap || typeof exportsMap !== 'object') {
    return exportsMap;
  }
  return Object.fromEntries(
    Object.entries(exportsMap)
      .filter(([key]) => !key.startsWith('types@'))
      .map(([key, val]) => [key, typeof val === 'object' ? stripLooseExports(val) : val]),
  );
};

// the frameworks whose components are written in .jsx are hovered in every example, so they bring their own
// declarations, comments and links included. what each is read from, by the name it is imported by
const FRAMEWORK_TYPES = {
  'react': '@types/react',
  'react-dom': '@types/react-dom',
  'csstype': 'csstype',
  'preact': 'preact',
  '@preact/signals': '@preact/signals',
  '@preact/signals-core': '@preact/signals-core',
  'solid-js': 'solid-js',
  '@solidjs/web': '@solidjs/web',
  '@solidjs/signals': '@solidjs/signals',
};

// declarations nobody meets in an example: servers, tests, older TypeScripts, and react's unreleased parts
const NOT_NEEDED =
  /(^|\/)(node_modules|ts\d|test|test-utils|canary|experimental|compat|debug|devtools)|(server|static)\b/;

// a .vue or .svelte file has no hover, and their router.js reads little of the framework, so these are short
const PEER_TYPES = {
  '/node_modules/vue/package.json': JSON.stringify({
    name: 'vue',
    version: '3.5.0',
    types: './index.d.ts',
  }),
  '/node_modules/vue/index.d.ts': `
export type VNodeChild = any;
export interface App<HostElement = any> {
  config: Record<string, any>;
  use(plugin: any, ...options: any[]): this;
  provide<T>(key: string | symbol, value: T): this;
  component(name: string, component?: any): any;
  mount(rootContainer: HostElement | string): ComponentPublicInstance;
  unmount(): void;
}
export type ComponentOptions<P = any> = Record<string, any>;
export type ComponentPublicInstance<P = any> = Record<string, any>;
export type DefineComponent<Props = any> = new (...args: any[]) => { $props: Props };
export type FunctionalComponent<Props = any> = (props: Props, context: any) => any;
export type VNodeProps = Record<string, any>;
export type AnchorHTMLAttributes = Record<string, any>;
export interface Ref<T = any> { value: T; }
export function ref<T>(value: T): Ref<T>;
export function shallowRef<T>(value: T): Ref<T>;
export function computed<T>(getter: () => T): Readonly<Ref<T>>;
export function watch(source: any, cb: any, options?: Record<string, any>): () => void;
export function h(type: any, propsOrChildren?: any, children?: any): any;
export function createApp(rootComponent: any, rootProps?: Record<string, any>): App;
export function createSSRApp(rootComponent: any, rootProps?: Record<string, any>): App;
`,
  '/node_modules/svelte/package.json': JSON.stringify({
    name: 'svelte',
    version: '5.18.0',
    types: './index.d.ts',
    exports: {
      '.': { types: './index.d.ts' },
      './elements': { types: './elements.d.ts' },
    },
  }),
  '/node_modules/svelte/elements.d.ts': `
export type HTMLAnchorAttributes = Record<string, any>;
`,
  '/node_modules/svelte/index.d.ts': `
export type Component<Props extends Record<string, any> = any, Exports extends Record<string, any> = any, Bindings extends keyof Props | '' = string> =
  ((internals: any, props: Props) => Exports) & { __propDef?: { props: Props } };
export type Snippet<Parameters extends readonly unknown[] = []> = {
  (...args: Parameters): any;
};
export function mount<Props extends Record<string, any>, Exports extends Record<string, any>>(
  component: Component<Props, Exports, any>,
  options: { target: Document | Element | ShadowRoot; props?: Props; context?: Map<any, any> },
): Exports;
export function hydrate<Props extends Record<string, any>, Exports extends Record<string, any>>(
  component: Component<Props, Exports, any>,
  options: { target: Document | Element | ShadowRoot; props?: Props; context?: Map<any, any> },
): Exports;
export function unmount(component: Record<string, any>, options?: { outro?: boolean }): Promise<void>;
export function setContext<T>(key: any, context: T): T;
export function getContext<T>(key: any): T;
export function flushSync<T>(fn?: () => T): T;
export function untrack<T>(fn: () => T): T;
`,
};

const buildTypesBundle = async () => {
  const files = { ...PEER_TYPES };
  const addTypesDir = async (pkgName, dir, prefix = '') => {
    const entries = (await fs.readdir(dir, { recursive: true }))
      .map((entry) => entry.split(sep).join('/'))
      // .ts and not .d.ts, since the router's types/names.ts is one of the declarations
      .filter((entry) => entry.endsWith('.ts') && !entry.startsWith('loose/'))
      .sort();
    for (const entry of entries) {
      const virtualPath = prefix ? `/node_modules/${pkgName}/${prefix}/${entry}` : `/node_modules/${pkgName}/${entry}`;
      files[virtualPath] = await fs.readFile(resolve(dir, entry), 'utf8');
    }
  };
  const addPackageJson = (pkg, overrides = {}) => {
    files[`/node_modules/${pkg.name}/package.json`] = JSON.stringify({
      name: pkg.name,
      version: pkg.version,
      type: pkg.type,
      ...overrides,
      ...(pkg.exports ? { exports: stripLooseExports(pkg.exports) } : {}),
    });
  };

  const mainPkg = await readJson(resolve(NAV_ROUTER, 'package.json'));
  addPackageJson(mainPkg, { types: './types/index.d.ts' });
  await addTypesDir(mainPkg.name, resolve(NAV_ROUTER, 'types'), 'types');

  const pluginsDir = resolve(NAV_ROUTER, 'packages/plugins');
  const pluginsPkg = await readJson(resolve(pluginsDir, 'package.json'));
  addPackageJson(pluginsPkg, { types: './index.d.ts' });
  files[`/node_modules/${pluginsPkg.name}/index.d.ts`] = await fs.readFile(resolve(pluginsDir, 'index.d.ts'), 'utf8');
  await addTypesDir(pluginsPkg.name, resolve(pluginsDir, 'types'), 'types');

  const polyfillDir = resolve(NAV_ROUTER, 'packages/polyfill');
  const polyfillPkg = await readJson(resolve(polyfillDir, 'package.json'));
  addPackageJson(polyfillPkg, { types: './index.d.ts' });
  await addTypesDir(polyfillPkg.name, polyfillDir);

  for (const [name, from] of Object.entries(FRAMEWORK_TYPES)) {
    const dir = findPkgDir(from);
    const { version, types, typings, exports } = await readJson(resolve(dir, 'package.json'));
    files[`/node_modules/${name}/package.json`] = JSON.stringify({ name, version, types: types ?? typings, exports });
    for (const file of await fs.readdir(dir, { recursive: true })) {
      const entry = file.split(sep).join('/');
      if (entry.endsWith('.d.ts') && !NOT_NEEDED.test(entry)) {
        files[`/node_modules/${name}/${entry}`] = await fs.readFile(resolve(dir, file), 'utf8');
      }
    }
  }

  for (const fw of ['react', 'preact', 'solid', 'vue', 'svelte']) {
    const fwDir = resolve(NAV_ROUTER, 'integrations', fw);
    const fwPkg = await readJson(resolve(fwDir, 'package.json'));
    addPackageJson(fwPkg, { types: './index.d.ts' });
    await addTypesDir(fwPkg.name, fwDir);
  }

  const out = resolve(pub, 'sandbox/chunks/types.json');
  const json = JSON.stringify(files);
  await fs.writeFile(out, json);
  console.log(
    `[site] types.json → ${out} (${(Buffer.byteLength(json) / 1024).toFixed(1)} KB, ${
      Object.keys(files).length
    } files)`,
  );
};

// bundles @nav-router/svelte (compiling its internal .svelte and .svelte.js rune modules) into public/libs/svelte/index.js
const buildSvelteIntegration = async () => {
  const { compile, compileModule } = require('svelte/compiler');
  const out = resolve(pub, 'libs/svelte');
  await fs.rm(out, { recursive: true, force: true });
  await build({
    absWorkingDir: docsRoot,
    nodePaths,
    entryPoints: { index: resolve(NAV_ROUTER, 'integrations/svelte/index.svelte.js') },
    bundle: true,
    format: 'esm',
    external: ['nav-router', 'nav-router/*', 'svelte', 'svelte/*'],
    outdir: out,
    plugins: [{
      name: 'svelte-integration',
      setup(b) {
        b.onLoad({ filter: /\.svelte$/ }, async ({ path }) => {
          const source = await fs.readFile(path, 'utf8');
          const { js } = compile(source, { filename: path, generate: 'client', css: 'injected' });
          return { contents: js.code, loader: 'js' };
        });
        b.onLoad({ filter: /\.svelte\.js$/ }, async ({ path }) => {
          const source = await fs.readFile(path, 'utf8');
          const { js } = compileModule(source, { filename: path, generate: 'client' });
          return { contents: js.code, loader: 'js' };
        });
      },
    }],
  });
  console.log(`[site] integrations/svelte → ${out}/index.js`);
};

// bundles each UI framework's runtime with code-splitting so all entrypoints share one singleton instance
const buildVendorRuntimes = async () => {
  const vendor = resolve(pub, 'libs/vendor');
  await fs.rm(vendor, { recursive: true, force: true });

  const common = {
    absWorkingDir: docsRoot,
    nodePaths,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    logLevel: 'warning',
  };

  const reactEntries = {
    'react': 'react',
    'jsx-runtime': 'react/jsx-runtime',
    'react-dom': 'react-dom',
    'react-dom-client': 'react-dom/client',
  };
  await build({
    ...common,
    entryPoints: Object.fromEntries(Object.keys(reactEntries).map((k) => [k, `cjs-esm:${k}`])),
    define: { 'process.env.NODE_ENV': '"development"' },
    outdir: resolve(vendor, 'react'),
    plugins: [{
      name: 'cjs-named-exports',
      setup(b) {
        b.onResolve({ filter: /^cjs-esm:/ }, ({ path }) => ({ path: path.slice(8), namespace: 'cjs-esm' }));
        b.onLoad({ filter: /.*/, namespace: 'cjs-esm' }, ({ path: key }) => {
          const spec = reactEntries[key];
          const names = Object.keys(require(spec)).filter((n) => n !== 'default' && /^[A-Za-z_$][\w$]*$/.test(n));
          return {
            resolveDir: docsRoot,
            loader: 'js',
            contents: `import mod from ${JSON.stringify(spec)};\nexport default mod;\nexport const { ${
              names.join(', ')
            } } = mod;\n`,
          };
        });
      },
    }],
  });

  await build({
    ...common,
    entryPoints: {
      'preact': 'preact',
      'hooks': 'preact/hooks',
      'jsx-runtime': 'preact/jsx-runtime',
      'signals': '@preact/signals',
      'signals-core': '@preact/signals-core',
    },
    outdir: resolve(vendor, 'preact'),
  });

  await build({
    ...common,
    conditions: ['browser', 'import', 'default'],
    entryPoints: {
      'solid-js': 'solid-js',
      'web': '@solidjs/web',
    },
    outdir: resolve(vendor, 'solid'),
  });

  await build({
    ...common,
    conditions: ['browser', 'import', 'default'],
    entryPoints: { 'vue': 'vue' },
    define: {
      'process.env.NODE_ENV': '"production"',
      '__VUE_OPTIONS_API__': 'true',
      '__VUE_PROD_DEVTOOLS__': 'false',
      '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': 'false',
    },
    outdir: resolve(vendor, 'vue'),
  });

  await build({
    ...common,
    conditions: ['browser', 'svelte', 'import', 'default'],
    entryPoints: {
      'svelte': 'svelte',
      'reactivity': 'svelte/reactivity',
      'internal-client': 'svelte/internal/client',
      'internal-disclose-version': 'svelte/internal/disclose-version',
      'internal-init-operations': 'svelte/internal/init-operations',
      'internal-flags-legacy': 'svelte/internal/flags/legacy',
      'internal-flags-async': 'svelte/internal/flags/async',
      'internal-flags-tracing': 'svelte/internal/flags/tracing',
    },
    outdir: resolve(vendor, 'svelte'),
  });

  console.log(`[site] framework vendor runtimes → ${vendor}`);
};

// bundles lazy in-browser compilers for Vue SFCs, Svelte 5 components, and Solid 2 JSX (loaded only on their example pages)
const buildLazyCompilers = async () => {
  const out = resolve(pub, 'libs/compilers');
  await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(out, { recursive: true });

  await build({
    absWorkingDir: docsRoot,
    nodePaths,
    stdin: {
      resolveDir: docsRoot,
      contents: `export { compile, compileModule } from 'svelte/compiler';`,
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    outfile: resolve(out, 'svelte.js'),
  });

  await build({
    absWorkingDir: docsRoot,
    nodePaths,
    stdin: {
      resolveDir: docsRoot,
      contents: `
import { compileScript, compileStyleAsync, compileTemplate, parse } from 'vue/compiler-sfc';

export const compileVue = async (filename, source) => {
  const { descriptor, errors } = parse(source, { filename });
  if (errors.length) {
    throw errors[0];
  }
  const id = filename.replace(/\\W/g, '-');
  const hasScoped = descriptor.styles.some(({ scoped }) => scoped);
  const scopeId = hasScoped ? \`data-v-\${id}\` : undefined;
  let code = '';
  if (descriptor.script || descriptor.scriptSetup) {
    const { content } = compileScript(descriptor, {
      id,
      inlineTemplate: true,
      genDefaultAs: 'component',
      templateOptions: { scoped: hasScoped, compilerOptions: { scopeId } },
    });
    code = content;
  }
  else if (descriptor.template) {
    const tpl = compileTemplate({
      source: descriptor.template.content,
      filename,
      id,
      scoped: hasScoped,
      compilerOptions: { scopeId },
    });
    code = \`\${tpl.code.replace(/\\bexport\\s+function\\s+render\\b/, 'function __render__')}\\nconst component = { render: __render__ };\`;
  }
  else {
    code = 'const component = {};';
  }
  const styles = await Promise.all(
    descriptor.styles.map(({ content: css, scoped }) =>
      compileStyleAsync({ source: css, filename, id: \`data-v-\${id}\`, scoped: Boolean(scoped) })
    ),
  );
  const css = styles.map(({ code: c }) => c).join('\\n');
  return [
    code,
    hasScoped ? \`component.__scopeId = \${JSON.stringify(scopeId)};\` : '',
    css && \`document.head.append(Object.assign(document.createElement('style'), { textContent: \${JSON.stringify(css)} }));\`,
    'export default component;',
  ].filter(Boolean).join('\\n');
};
`,
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    conditions: ['browser', 'import', 'module'],
    minify: true,
    outfile: resolve(out, 'vue.js'),
  });

  // patch the single is_shared flag byte on Solid 2's WASI compiler memory import so it runs
  // synchronously on a standard WebAssembly.Memory without requiring COOP/COEP SharedArrayBuffer headers
  const wasmPath = require.resolve('@solidjs/compiler-wasm32-wasi/compiler.wasm32-wasi.wasm');
  const rawWasm = Buffer.from(await fs.readFile(wasmPath));
  const needle = Buffer.from([0x03, ...Buffer.from('env'), 0x06, ...Buffer.from('memory'), 0x02, 0x03]);
  const flagIdx = rawWasm.indexOf(needle);
  if (flagIdx === -1) {
    throw new Error('sync-sandbox: expected shared memory import header in @solidjs/compiler-wasm32-wasi');
  }
  rawWasm[flagIdx + needle.length - 1] = 0x01;
  await fs.writeFile(resolve(out, 'solid.wasm'), rawWasm);

  await build({
    absWorkingDir: docsRoot,
    nodePaths,
    stdin: {
      resolveDir: docsRoot,
      contents: `
import { createContext } from '@emnapi/runtime';
import { instantiateNapiModule, WASI } from '@napi-rs/wasm-runtime';

let ready;
const load = async () => {
  const res = await fetch(new URL('./solid.wasm', import.meta.url));
  if (!res.ok) {
    throw new Error(\`Failed to load Solid compiler (\${res.status})\`);
  }
  const bytes = await res.arrayBuffer();
  const memory = new WebAssembly.Memory({ initial: 4000, maximum: 65536, shared: false });
  const { napiModule } = await instantiateNapiModule(bytes, {
    context: createContext(),
    wasi: new WASI({ version: 'preview1' }),
    overwriteImports(importObject) {
      importObject.env = {
        ...importObject.env,
        ...importObject.napi,
        ...importObject.emnapi,
        memory,
      };
      return importObject;
    },
    beforeInit({ instance }) {
      for (const name of Object.keys(instance.exports)) {
        if (name.startsWith('__napi_register__')) {
          instance.exports[name]();
        }
      }
    },
  });
  return napiModule.exports;
};

export const compileSolid = async (filename, source) => {
  ready ??= load();
  const compiler = await ready;
  return compiler.transform(source, { filename, generate: 'dom' }).code;
};
`,
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    outfile: resolve(out, 'solid.js'),
  });

  console.log(`[site] lazy framework compilers → ${out}`);
};

const playgroundAssets = resolve(dirname(require.resolve('@semantic-ui/playground/package.json')), 'dist/assets');
await copy(playgroundAssets, resolve(pub, 'sandbox'));
await buildTypesBundle();
await copy(resolve(NAV_ROUTER, 'src'), resolve(pub, 'libs/nav-router'));
await copy(resolve(NAV_ROUTER, 'packages/plugins/src'), resolve(pub, 'libs/plugins'));
await copy(resolve(NAV_ROUTER, 'packages/polyfill'), resolve(pub, 'libs/polyfill'));
for (const fw of ['react', 'preact', 'solid', 'vue']) {
  await copy(resolve(NAV_ROUTER, 'integrations', fw), resolve(pub, 'libs', fw));
}
await buildSvelteIntegration();
await buildVendorRuntimes();
await buildLazyCompilers();

// the package doesn't export its package.json, so it's found from its entry
const utilsEntry = require.resolve('@semantic-ui/utils');
const utilsDir = utilsEntry.slice(0, utilsEntry.lastIndexOf('@semantic-ui/utils') + '@semantic-ui/utils'.length);
const utils = JSON.parse(await fs.readFile(resolve(utilsDir, 'package.json'), 'utf8'));
await fs.rm(resolve(pub, 'libs/utils'), { recursive: true, force: true });
await fs.mkdir(resolve(pub, 'libs/utils'), { recursive: true });
await fs.copyFile(resolve(utilsDir, utils.exports['.'].importmap), resolve(pub, 'libs/utils/index.js'));
console.log(
  `[site] @semantic-ui/utils@${utils.version} (${utils.exports['.'].importmap}) → public/libs/utils/index.js`,
);
