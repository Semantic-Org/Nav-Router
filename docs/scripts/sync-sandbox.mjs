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
const pub = resolve(here, '../public');
const NAV_ROUTER = [resolve(here, '../..'), resolve(here, '../../../nav-router')]
  .find((dir) => existsSync(resolve(dir, 'src/index.js')));
const rootRequire = createRequire(resolve(NAV_ROUTER, 'package.json'));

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

// compact peer framework declarations so every @nav-router/* type, hook, and JSX tag resolves
// cleanly in the playground TypeScript service without shipping megabytes of vendor .d.ts files
const PEER_TYPES = {
  '/node_modules/react/package.json': JSON.stringify({
    name: 'react',
    version: '19.0.0',
    types: './index.d.ts',
    exports: {
      '.': { types: './index.d.ts' },
      './jsx-runtime': { types: './jsx-runtime.d.ts' },
    },
  }),
  '/node_modules/react/index.d.ts': `
export type Key = string | number | bigint;
export interface ReactElement<P = unknown, T extends string | JSXElementConstructor<any> = string | JSXElementConstructor<any>> {
  type: T;
  props: P;
  key: string | null;
}
export type JSXElementConstructor<P> = ((props: P) => ReactNode) | (new (props: P) => Component<any, any>);
export type ReactNode =
  | ReactElement
  | string
  | number
  | bigint
  | Iterable<ReactNode>
  | boolean
  | null
  | undefined;
export type PropsWithChildren<P = unknown> = P & { children?: ReactNode };
export interface RefObject<T> { current: T; }
export type Ref<T> = ((instance: T | null) => void) | RefObject<T | null> | null;
export interface RefAttributes<T> { key?: Key | null; ref?: Ref<T>; }
export type CSSProperties = Record<string, string | number | undefined>;
export interface HTMLAttributes<T> {
  className?: string;
  id?: string;
  style?: CSSProperties;
  title?: string;
  tabIndex?: number;
  role?: string;
  'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  onClick?: (event: MouseEvent) => void;
  onChange?: (event: Event & { target: T; currentTarget: T }) => void;
  children?: ReactNode;
}
export interface AnchorHTMLAttributes<T> extends HTMLAttributes<T> {
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
}
export type FC<P = {}> = (props: P) => ReactNode;
export type FunctionComponent<P = {}> = FC<P>;
export class Component<P = {}, S = {}> {
  props: Readonly<P>;
  state: Readonly<S>;
  constructor(props: P);
  setState(state: Partial<S> | ((prev: Readonly<S>, props: Readonly<P>) => Partial<S>)): void;
  render(): ReactNode;
}
export function StrictMode(props: { children?: ReactNode }): ReactElement;
export function Fragment(props: { children?: ReactNode }): ReactElement;
export function Suspense(props: { fallback?: ReactNode; children?: ReactNode }): ReactElement;
export function createElement<P extends Record<string, unknown>>(
  type: string | JSXElementConstructor<P>,
  props?: P | null,
  ...children: ReactNode[]
): ReactElement<P>;
export function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void];
export function useState<S = undefined>(): [S | undefined, (value: S | undefined | ((prev: S | undefined) => S | undefined)) => void];
export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
export function useLayoutEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
export function useRef<T>(initialValue: T): RefObject<T>;
export function useRef<T>(initialValue: T | null): RefObject<T | null>;
export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
export function useCallback<T extends (...args: never[]) => unknown>(callback: T, deps: readonly unknown[]): T;
export function useId(): string;
export type TransitionFunction = () => void | Promise<void>;
export function useTransition(): [boolean, (callback: TransitionFunction) => void];
export function useOptimistic<State, Value = State>(
  passthrough: State,
  reducer?: (state: State, optimisticValue: Value) => State,
): [State, (action: Value) => void];
export function use<T>(usable: Promise<T> | Context<T>): T;
export function useSyncExternalStore<Snapshot>(
  subscribe: (onStoreChange: () => void) => () => void,
  getSnapshot: () => Snapshot,
  getServerSnapshot?: () => Snapshot,
): Snapshot;
export interface Context<T> { Provider: FC<{ value: T; children?: ReactNode }>; }
export function createContext<T>(defaultValue: T): Context<T>;
export function useContext<T>(context: Context<T>): T;
export function forwardRef<T, P = {}>(render: (props: P, ref: Ref<T>) => ReactNode): FC<P & RefAttributes<T>>;
export function memo<T extends FC<any>>(component: T): T;
export namespace JSX {
  type Element = ReactElement;
  interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
}
declare global {
  namespace JSX {
    type Element = ReactElement;
    interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
  }
}
`,
  '/node_modules/react/jsx-runtime.d.ts': `
import type { Key, ReactElement } from 'react';
export { Fragment } from 'react';
export function jsx(type: unknown, props: Record<string, unknown>, key?: Key): ReactElement;
export function jsxs(type: unknown, props: Record<string, unknown>, key?: Key): ReactElement;
export namespace JSX {
  type Element = ReactElement;
  interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
}
declare global {
  namespace JSX {
    type Element = ReactElement;
    interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
  }
}
`,
  '/node_modules/react-dom/package.json': JSON.stringify({
    name: 'react-dom',
    version: '19.0.0',
    exports: {
      '.': { types: './index.d.ts' },
      './client': { types: './client.d.ts' },
    },
  }),
  '/node_modules/react-dom/index.d.ts': `
import type { ReactElement, ReactNode } from 'react';
export function flushSync<R>(fn: () => R): R;
export function createPortal(children: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactElement;
`,
  '/node_modules/react-dom/client.d.ts': `
import type { ReactNode } from 'react';
export interface ErrorInfo { componentStack?: string | null; }
export interface RootOptions {
  identifierPrefix?: string;
  onUncaughtError?: (error: unknown, errorInfo: ErrorInfo) => void;
  onCaughtError?: (error: unknown, errorInfo: ErrorInfo) => void;
  onRecoverableError?: (error: unknown, errorInfo: ErrorInfo) => void;
}
export interface HydrationOptions extends RootOptions {}
export interface Root { render(children: ReactNode): void; unmount(): void; }
export function createRoot(container: Element | DocumentFragment, options?: RootOptions): Root;
export function hydrateRoot(container: Element | Document, initialChildren: ReactNode, options?: HydrationOptions): Root;
`,
  '/node_modules/preact/package.json': JSON.stringify({
    name: 'preact',
    version: '11.0.0',
    exports: {
      '.': { types: './index.d.ts' },
      './hooks': { types: './hooks.d.ts' },
      './jsx-runtime': { types: './jsx-runtime.d.ts' },
    },
  }),
  '/node_modules/preact/index.d.ts': `
export type Key = string | number | bigint;
export interface VNode<P = {}> { type: ComponentType<P> | string; props: P & { children: ComponentChildren }; key: Key | null; }
export type ComponentChild = VNode<any> | string | number | bigint | boolean | null | undefined;
export type ComponentChildren = ComponentChild | ComponentChild[];
export type RenderableProps<P> = Readonly<P & { children?: ComponentChildren }>;
export type FunctionComponent<P = {}> = (props: RenderableProps<P>) => ComponentChildren;
export interface ComponentClass<P = {}, S = {}> { new (props: P, context?: unknown): { props: RenderableProps<P>; state: Readonly<S>; render(props?: RenderableProps<P>, state?: Readonly<S>): ComponentChildren }; }
export type ComponentType<P = {}> = ComponentClass<P> | FunctionComponent<P>;
export function h<P>(type: string | ComponentType<P>, props: P | null, ...children: ComponentChildren[]): VNode<P>;
export function Fragment(props: { children?: ComponentChildren }): VNode;
export function render(vnode: ComponentChildren, parent: Element | Document | ShadowRoot | DocumentFragment): void;
export function hydrate(vnode: ComponentChildren, parent: Element | Document | ShadowRoot | DocumentFragment): void;
export namespace JSX {
  type Element = VNode<any>;
  interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
}
`,
  '/node_modules/preact/hooks.d.ts': `
export function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void];
export function useState<S = undefined>(): [S | undefined, (value: S | undefined | ((prev: S | undefined) => S | undefined)) => void];
export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
export function useLayoutEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
export function useRef<T>(initialValue: T): { current: T };
export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
export function useCallback<T extends (...args: never[]) => unknown>(callback: T, deps: readonly unknown[]): T;
export function useId(): string;
`,
  '/node_modules/preact/jsx-runtime.d.ts': `
import type { Key, VNode } from 'preact';
export { Fragment } from 'preact';
export function jsx(type: unknown, props: Record<string, unknown>, key?: Key): VNode;
export function jsxs(type: unknown, props: Record<string, unknown>, key?: Key): VNode;
export namespace JSX {
  type Element = VNode;
  interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
}
`,
  '/node_modules/@preact/signals/package.json': JSON.stringify({
    name: '@preact/signals',
    version: '2.0.0',
    types: './index.d.ts',
  }),
  '/node_modules/@preact/signals/index.d.ts': `
export interface ReadonlySignal<T = unknown> {
  readonly value: T;
  peek(): T;
  subscribe(fn: (value: T) => void): () => void;
  valueOf(): T;
  toString(): string;
}
export interface Signal<T = unknown> extends ReadonlySignal<T> { value: T; }
export function signal<T>(value: T): Signal<T>;
export function signal<T = undefined>(): Signal<T | undefined>;
export function computed<T>(fn: () => T): ReadonlySignal<T>;
export function effect(fn: () => void | (() => void)): () => void;
export function batch<T>(fn: () => T): T;
export function untracked<T>(fn: () => T): T;
export function useSignal<T>(value: T): Signal<T>;
export function useSignal<T = undefined>(): Signal<T | undefined>;
export function useComputed<T>(fn: () => T): ReadonlySignal<T>;
export function useSignalEffect(fn: () => void | (() => void)): void;
`,
  '/node_modules/solid-js/package.json': JSON.stringify({
    name: 'solid-js',
    version: '2.0.0',
    types: './index.d.ts',
  }),
  '/node_modules/solid-js/index.d.ts': `
import type { JSX } from '@solidjs/web';
export type { JSX };
export type Accessor<T> = () => T;
export type Setter<T> = {
  <U extends T>(value: (prev: T) => U): U;
  <U extends T>(value: Exclude<U, Function>): U;
};
export type Signal<T> = [get: Accessor<T>, set: Setter<T>];
export type ParentProps<P = {}> = P & { children?: JSX.Element };
export type Component<P = {}> = (props: P) => JSX.Element;
export function createSignal<T>(value: T, options?: { equals?: false | ((prev: T, next: T) => boolean); name?: string }): Signal<T>;
export function createSignal<T>(): Signal<T | undefined>;
export function createMemo<T>(fn: (prev?: T) => T, value?: T, options?: { equals?: false | ((prev: T, next: T) => boolean) }): Accessor<T>;
export function createEffect<T>(compute: (prev?: T) => T, effect?: (value: T, prev: T | undefined) => void | (() => void)): void;
export function onCleanup(fn: () => void): void;
export function untrack<T>(fn: Accessor<T>): T;
export function For<T, U extends JSX.Element>(props: {
  each: readonly T[] | undefined | null | false;
  fallback?: JSX.Element;
  children: (item: T, index: Accessor<number>) => U;
}): JSX.Element;
export function Show<T>(props: {
  when: T | undefined | null | false;
  fallback?: JSX.Element;
  children: JSX.Element | ((item: Accessor<NonNullable<T>>) => JSX.Element);
}): JSX.Element;
`,
  '/node_modules/@solidjs/web/package.json': JSON.stringify({
    name: '@solidjs/web',
    version: '2.0.0',
    types: './index.d.ts',
  }),
  '/node_modules/@solidjs/web/index.d.ts': `
export namespace JSX {
  type ArrayElement = Array<Element>;
  type Element = Node | ArrayElement | (string & {}) | number | boolean | null | undefined;
  interface IntrinsicElements { [elemName: string]: Record<string, unknown>; }
}
export type AssetManifest = Record<string, unknown>;
export interface AssetResolver { resolve(id: string): unknown; }
export type AssetResolverFn = (id: string) => unknown;
export function render(code: () => JSX.Element, element: Element | Document): () => void;
export function hydrate(code: () => JSX.Element, element: Element | Document): () => void;
`,
  '/node_modules/vue/package.json': JSON.stringify({
    name: 'vue',
    version: '3.5.0',
    types: './index.d.ts',
  }),
  '/node_modules/vue/index.d.ts': `
export interface VNode { type: unknown; props: Record<string, unknown> | null; children: VNodeChild; }
export type VNodeChildAtom = VNode | string | number | boolean | null | undefined | void;
export type VNodeChild = VNodeChildAtom | VNodeChildAtom[];
export interface App<HostElement = Element> {
  config: Record<string, unknown>;
  use<Options extends unknown[]>(plugin: { install?: (app: App, ...options: Options) => unknown } | ((app: App, ...options: Options) => unknown), ...options: Options): this;
  provide<T>(key: string | symbol, value: T): this;
  component(name: string, component?: ComponentOptions): this;
  mount(rootContainer: HostElement | string): ComponentPublicInstance;
  unmount(): void;
}
export type ComponentOptions<P = Record<string, unknown>> = Record<string, unknown> & { props?: P | string[] };
export type ComponentPublicInstance<P = Record<string, unknown>> = { $props: P; $el: Element | null };
export type DefineComponent<Props = Record<string, unknown>> = new () => ComponentPublicInstance<Props>;
export interface Ref<T = unknown> { value: T; }
export interface ComputedRef<T = unknown> { readonly value: T; }
export function ref<T>(value: T): Ref<T>;
export function ref<T = undefined>(): Ref<T | undefined>;
export function shallowRef<T>(value: T): Ref<T>;
export function computed<T>(getter: () => T): ComputedRef<T>;
export function watch<T>(source: Ref<T> | ComputedRef<T> | (() => T), cb: (value: T, oldValue: T) => void, options?: { immediate?: boolean; deep?: boolean }): () => void;
export function h(type: string | ComponentOptions | DefineComponent<any>, propsOrChildren?: Record<string, unknown> | VNodeChild, children?: VNodeChild): VNode;
export function createApp(rootComponent: ComponentOptions | DefineComponent<any>, rootProps?: Record<string, unknown>): App;
export function createSSRApp(rootComponent: ComponentOptions | DefineComponent<any>, rootProps?: Record<string, unknown>): App;
`,
  '/node_modules/svelte/package.json': JSON.stringify({
    name: 'svelte',
    version: '5.18.0',
    types: './index.d.ts',
  }),
  '/node_modules/svelte/index.d.ts': `
export type Component<
  Props extends Record<string, any> = Record<string, any>,
  Exports extends Record<string, any> = Record<string, any>,
  Bindings extends keyof Props | '' = string,
> = ((internals: unknown, props: Props) => Exports) & { __propDef?: { props: Props; bindings?: Bindings } };
export interface Snippet<Parameters extends readonly unknown[] = []> {
  (...args: Parameters): { '{@render ...} must be called in template': never };
}
export function mount<Props extends Record<string, any>, Exports extends Record<string, any>>(
  component: Component<Props, Exports, any>,
  options: { target: Document | Element | ShadowRoot; props?: Props; context?: Map<unknown, unknown> },
): Exports;
export function hydrate<Props extends Record<string, any>, Exports extends Record<string, any>>(
  component: Component<Props, Exports, any>,
  options: { target: Document | Element | ShadowRoot; props?: Props; context?: Map<unknown, unknown> },
): Exports;
export function unmount(component: Record<string, any>, options?: { outro?: boolean }): Promise<void>;
export function setContext<T>(key: unknown, context: T): T;
export function getContext<T>(key: unknown): T;
export function flushSync<T>(fn?: () => T): T;
export function untrack<T>(fn: () => T): T;

declare global {
  function $props<T = Record<string, unknown>>(): T;
  function $state<T>(initial: T): T;
  function $state<T = undefined>(): T | undefined;
  namespace $state {
    function raw<T>(initial: T): T;
    function snapshot<T>(state: T): T;
  }
  function $derived<T>(expression: T): T;
  namespace $derived {
    function by<T>(fn: () => T): T;
  }
  function $effect(fn: () => void | (() => void)): void;
}
`,
};

const buildTypesBundle = async () => {
  const files = { ...PEER_TYPES };
  const addTypesDir = async (pkgName, dir, prefix = '') => {
    const entries = (await fs.readdir(dir, { recursive: true }))
      .map((entry) => entry.split(sep).join('/'))
      .filter((entry) => entry.endsWith('.d.ts') && !entry.startsWith('loose/'))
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
  const { compile, compileModule } = rootRequire('svelte/compiler');
  const out = resolve(pub, 'libs/svelte');
  await fs.rm(out, { recursive: true, force: true });
  await build({
    absWorkingDir: NAV_ROUTER,
    entryPoints: { index: resolve(NAV_ROUTER, 'integrations/svelte/index.svelte.js') },
    bundle: true,
    format: 'esm',
    external: ['nav-router', 'nav-router/reactive', 'svelte', 'svelte/*'],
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
    absWorkingDir: NAV_ROUTER,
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
    define: { 'process.env.NODE_ENV': '"production"' },
    outdir: resolve(vendor, 'react'),
    plugins: [{
      name: 'cjs-named-exports',
      setup(b) {
        b.onResolve({ filter: /^cjs-esm:/ }, ({ path }) => ({ path: path.slice(8), namespace: 'cjs-esm' }));
        b.onLoad({ filter: /.*/, namespace: 'cjs-esm' }, ({ path: key }) => {
          const spec = reactEntries[key];
          const names = Object.keys(rootRequire(spec)).filter((n) => n !== 'default' && /^[A-Za-z_$][\w$]*$/.test(n));
          return {
            resolveDir: NAV_ROUTER,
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
    absWorkingDir: NAV_ROUTER,
    stdin: {
      resolveDir: NAV_ROUTER,
      contents: `export { compile, compileModule } from 'svelte/compiler';`,
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    outfile: resolve(out, 'svelte.js'),
  });

  await build({
    absWorkingDir: NAV_ROUTER,
    stdin: {
      resolveDir: NAV_ROUTER,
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
  const wasmPath = rootRequire.resolve('@solidjs/compiler-wasm32-wasi/compiler.wasm32-wasi.wasm');
  const rawWasm = Buffer.from(await fs.readFile(wasmPath));
  const needle = Buffer.from([0x03, ...Buffer.from('env'), 0x06, ...Buffer.from('memory'), 0x02, 0x03]);
  const flagIdx = rawWasm.indexOf(needle);
  if (flagIdx === -1) {
    throw new Error('sync-sandbox: expected shared memory import header in @solidjs/compiler-wasm32-wasi');
  }
  rawWasm[flagIdx + needle.length - 1] = 0x01;
  await fs.writeFile(resolve(out, 'solid.wasm'), rawWasm);

  await build({
    absWorkingDir: NAV_ROUTER,
    stdin: {
      resolveDir: NAV_ROUTER,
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
