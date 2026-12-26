import '@nav-router/plugins/head';
import { afterEach, describe, expect, it } from 'vitest';

import { closeApp, openApp } from './helpers/app.js';

const posts = {
  'faster-builds': { title: 'Faster builds', summary: 'Builds finish in half the time.' },
};

const blog = {
  path: '/blog',
  meta: { description: 'Engineering notes from Acme.', robots: 'index, follow' },
  index: { view: () => '<h1>Blog</h1>' },
  routes: {
    post: {
      path: '/blog/:slug',
      data: ({ params }) => ({ post: posts[params.slug] }),
      meta: ({ data, params }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        canonical: `https://acme.example/blog/${params.slug}`,
      }),
      view: ({ data }) => `<h1>${data.post.title}</h1>`,
    },
    drafts: { path: '/blog/drafts', meta: { robots: null }, view: () => '<h1>Drafts</h1>' },
  },
};

const content = (name) => document.head.querySelector(`meta[name="${name}"]`)?.content;
const property = (name) => document.head.querySelector(`meta[property="${name}"]`)?.content;
const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');

afterEach(async () => {
  await closeApp();
  document.head.querySelector('meta[name="description"]')?.remove();
});

describe('meta', () => {
  it('writes description as <meta name>, an og: key as <meta property> and canonical as <link rel>', async () => {
    await openApp('/blog/faster-builds', { routes: { blog } });
    expect(content('description')).toBe('Builds finish in half the time.');
    expect(property('og:title')).toBe('Faster builds');
    expect(canonical()).toBe('https://acme.example/blog/faster-builds');
  });

  it('puts the values of a page over those of its section, and null removes one', async () => {
    const router = await openApp('/blog/faster-builds', { routes: { blog } });
    expect(content('description')).toBe('Builds finish in half the time.');
    expect(content('robots')).toBe('index, follow');

    await router.navigate('drafts');
    expect(content('description')).toBe('Engineering notes from Acme.');
    expect(content('robots')).toBeUndefined();
  });

  it('takes away the tags of a page when the next one does not set them', async () => {
    const router = await openApp('/blog/faster-builds', { routes: { blog } });
    await router.navigate('/blog');
    expect(property('og:title')).toBeUndefined();
    expect(canonical()).toBeUndefined();
  });

  it('writes into a tag that is in <head> already, and gives its old value back when the page is left', async () => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="description" content="Acme, for teams.">');
    const router = await openApp('/blog/faster-builds', { index: { view: () => '<h1>Acme</h1>' }, routes: { blog } });
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(content('description')).toBe('Builds finish in half the time.');

    await router.navigate('/');
    expect(content('description')).toBe('Acme, for teams.');
  });
});

describe('formatTitle', () => {
  const team = {
    path: '/teams/:org',
    title: ({ params }) => params.org,
    routes: {
      billing: { path: '/teams/:org/billing', title: 'Billing', view: () => '<h1>Billing</h1>' },
    },
  };

  it('formats document.title from the title of the page', async () => {
    await openApp('/teams/design/billing', { formatTitle: (title) => `${title} · Acme`, routes: { team } });
    expect(document.title).toBe('Billing · Acme');
  });

  it('receives the titles of the page and its sections, nearest first', async () => {
    await openApp('/teams/design/billing', {
      title: 'Acme',
      formatTitle: (title, titles) => titles.join(' — '),
      routes: { team },
    });
    expect(document.title).toBe('Billing — design — Acme');
  });
});
