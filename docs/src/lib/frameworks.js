// the frameworks a reader can pick, shared by the build (the sidebar's framework slots) and the
// browser (the picker, code variants). `slug` is the framework's folder in a url: a page under
// guides/solid/ or api/solid/ belongs to Solid alone.

export const FRAMEWORKS = [
  { id: 'core', slug: 'vanilla', label: 'Vanilla JS', pkg: null },
  { id: 'react', slug: 'react', label: 'React', pkg: '@nav-router/react' },
  { id: 'preact', slug: 'preact', label: 'Preact', pkg: '@nav-router/preact' },
  { id: 'solid', slug: 'solid', label: 'Solid', pkg: '@nav-router/solid' },
  { id: 'vue', slug: 'vue', label: 'Vue', pkg: '@nav-router/vue' },
  { id: 'svelte', slug: 'svelte', label: 'Svelte', pkg: '@nav-router/svelte' },
];

// a code block with no variant for the reader's framework borrows one: preact's is react's, then
// every framework falls back to the core version
export const FALLBACK = { preact: ['react'] };

export const fwById = (id) => FRAMEWORKS.find((f) => f.id === id) ?? FRAMEWORKS[0];

// the framework a page belongs to, from its id (guides/solid/quickstart → solid), or null for a
// page every framework shares
export function frameworkOf(id) {
  const clean = id.split('#')[0];
  if (clean === 'examples/first-router') { return 'core'; }
  const segment = clean.split('/')[1];
  return FRAMEWORKS.find((f) => f.slug === segment)?.id ?? null;
}

const VIEW_GUIDE = {
  core: 'dom-views',
  react: 'components',
  preact: 'components',
  solid: 'views',
  vue: 'components',
  svelte: 'components',
};

// the same page for another framework: guides/solid/quickstart → guides/react/quickstart, falling
// back to the target integration's entry page when a framework-specific subpage has no 1:1 twin
export function swapFramework(id, fw, written = null) {
  const clean = id.split('#')[0];
  const [section, , ...rest] = clean.split('/');
  const slug = fwById(fw).slug;
  if (section === 'examples') {
    return fw === 'core' ? 'examples/first-router' : `examples/${slug}`;
  }
  if (section === 'api') {
    return fw === 'core' ? 'api/router' : `api/${slug}`;
  }
  if (section === 'guides') {
    const subpage = rest.join('/');
    const entry = fw === 'core' ? 'dom-views' : 'quickstart';
    const candidates = [`guides/${slug}/${subpage}`];
    if (['components', 'views', 'dom-views'].includes(subpage)) {
      candidates.push(`guides/${slug}/${VIEW_GUIDE[fw]}`);
    }
    candidates.push(`guides/${slug}/${entry}`);
    const unique = [...new Set(candidates)];
    return unique.find((c) => !written || written.has(c)) ?? unique[0];
  }
  return [section, slug, ...rest].join('/');
}
