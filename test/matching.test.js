import { createRouter } from 'nav-router';
import { describe, expect, it } from 'vitest';

describe('match()', () => {
  const router = createRouter({
    routes: {
      member: { path: '/members/:id', params: { id: Number }, query: { tab: 'profile' } },
    },
  });

  it('returns the route of a URL with its params and query', () => {
    const found = router.match('/members/7?tab=activity');
    expect(found.route.name).toBe('member');
    expect(found.params).toEqual({ id: 7 });
    expect(found.query).toEqual({ tab: 'activity' });
  });

  it('returns null when no route matches', () => {
    expect(router.match('/teams')).toBeNull();
  });
});

describe('path patterns', () => {
  const router = createRouter({
    routes: {
      pricing: { path: '/pricing' },
      post: { path: '/blog/:slug' },
    },
  });

  it('matches a static path and nothing below it', () => {
    expect(router.match('/pricing').route.name).toBe('pricing');
    expect(router.match('/plans')).toBeNull();
    expect(router.match('/pricing/enterprise')).toBeNull();
  });

  it('matches a path with a slash at its end', () => {
    expect(router.match('/pricing/').route.name).toBe('pricing');
  });

  it('decodes one segment into a :param', () => {
    expect(router.match('/blog/hello%20world').params).toEqual({ slug: 'hello world' });
    expect(router.match('/blog/hello/world')).toBeNull();
  });
});

describe('declaring routes', () => {
  const routes = {
    team: {
      path: '/teams/:org',
      index: {},
      routes: {
        members: { path: '/teams/:org/members' },
      },
    },
  };

  it('matches the index route at the path of its section', () => {
    const { route } = createRouter({ routes }).match('/teams/acme');
    expect(route.isIndex).toBe(true);
    expect(route.parent.name).toBe('team');
  });

  it('matches an array of routes like a named map', () => {
    const router = createRouter({
      routes: [
        { name: 'team', path: '/teams/:org', routes: [{ name: 'members', path: '/teams/:org/members' }] },
        { name: 'pricing', path: '/pricing' },
      ],
    });
    expect(router.match('/teams/acme/members').route.name).toBe('members');
    expect(router.match('/pricing').route.name).toBe('pricing');
  });

  it('matches routes added with index(), section() and route() after createRouter()', () => {
    const router = createRouter();
    const home = router.index({ name: 'home' });
    const team = router.section({ name: 'team', path: '/teams/:org' });
    const overview = team.index();
    const member = team.route({ name: 'member', path: '/teams/:org/members/:id' });
    expect(router.match('/').route).toBe(home);
    expect(router.match('/teams/acme').route).toBe(overview);
    expect(router.match('/teams/acme/members/ada').route).toBe(member);
  });

  it('throws when a child path leaves out the path of its parent', () => {
    const teamWith = (members) => ({ team: { path: '/teams/:org', routes: { members } } });
    expect(() => createRouter({ routes: teamWith({ path: '/members' }) })).toThrowError();
    expect(() => createRouter({ routes: teamWith({ path: '/teams/:org/members' }) })).not.toThrowError();
  });

  it('matches only under base when one is set', () => {
    const router = createRouter({ base: '/app', routes });
    expect(router.match('/app/teams/acme/members').route.name).toBe('members');
    expect(router.match('/teams/acme/members')).toBeNull();
  });
});

describe('match priority', () => {
  const teams = [
    { name: 'team', path: '/teams/:slug' },
    { name: 'byNumber', path: '/teams/:id', params: { id: Number } },
    { name: 'create', path: '/teams/new' },
  ];

  it.each([
    ['as listed', teams],
    ['reversed', teams.toReversed()],
  ])('prefers a static segment to a :param, and a typed param to a plain one, with the routes %s', (_, routes) => {
    const router = createRouter({ routes });
    expect(router.match('/teams/new').route.name).toBe('create');
    expect(router.match('/teams/42').route.name).toBe('byNumber');
    expect(router.match('/teams/acme').route.name).toBe('team');
  });

  it('prefers a param with an allowed list or a validator to a plain one', () => {
    const router = createRouter({
      routes: {
        page: { path: '/:page' },
        legal: { path: '/:document', params: { document: { allowed: ['terms', 'privacy'] } } },
        ticket: { path: '/:ticket', params: { ticket: { validator: (ticket) => ticket.startsWith('T-') } } },
      },
    });
    expect(router.match('/terms').route.name).toBe('legal');
    expect(router.match('/T-7').route.name).toBe('ticket');
    expect(router.match('/about').route.name).toBe('page');
  });

  it('takes the route registered first when two rank the same', () => {
    const router = createRouter({
      routes: {
        profile: { path: '/people/:id', params: { id: Number } },
        badge: { path: '/people/:number', params: { number: Number } },
      },
    });
    expect(router.match('/people/7').route.name).toBe('profile');
  });
});

describe('typed params', () => {
  it('coerces a param to the type in its spec', () => {
    const router = createRouter({
      routes: {
        day: { path: '/rooms/:room/days/:date', params: { room: Number, date: Date } },
      },
    });
    expect(router.match('/rooms/42/days/2026-11-16').params).toEqual({ room: 42, date: new Date('2026-11-16') });
  });

  it('does not match a param that is not of its type, not allowed, or refused by its validator', () => {
    const router = createRouter({
      routes: {
        member: { path: '/members/:id', params: { id: Number } },
        settings: { path: '/settings/:tab', params: { tab: { allowed: ['profile', 'billing'] } } },
        order: { path: '/orders/:number', params: { number: { type: Number, validator: (n) => n > 0 } } },
      },
    });
    expect(router.match('/members/ada')).toBeNull();
    expect(router.match('/settings/secrets')).toBeNull();
    expect(router.match('/orders/0')).toBeNull();
    expect(router.match('/orders/1').params).toEqual({ number: 1 });
  });

  it('applies the params and query of a section to the routes below it', () => {
    const router = createRouter({
      routes: {
        project: {
          path: '/projects/:id',
          params: { id: Number },
          query: { page: 1 },
          routes: { issues: { path: '/projects/:id/issues' } },
        },
      },
    });
    expect(router.match('/projects/7/issues?page=2')).toMatchObject({ params: { id: 7 }, query: { page: 2 } });
    expect(router.match('/projects/acme/issues')).toBeNull();
  });
});

describe('typed query values', () => {
  const router = createRouter({
    routes: {
      issues: {
        path: '/issues',
        query: {
          status: { default: 'open', allowed: ['open', 'closed', 'all'] },
          page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
          tags: [String],
          assignees: [Number],
          archived: false,
          since: Date,
        },
      },
    },
  });
  const queryAt = (url) => router.match(url).query;

  it('coerces a value to the type in its spec', () => {
    expect(queryAt('/issues?status=closed&page=3&since=2026-11-16')).toMatchObject({
      status: 'closed',
      page: 3,
      since: new Date('2026-11-16'),
    });
  });

  it('reads a bare flag as true', () => {
    expect(queryAt('/issues?archived').archived).toBe(true);
  });

  it('fills in defaults for the keys that a URL leaves out, and [] for a list', () => {
    expect(queryAt('/issues')).toEqual({ status: 'open', page: 1, tags: [], assignees: [], archived: false });
  });

  it('keeps the match and falls back to the default for a value that is not valid', () => {
    expect(queryAt('/issues?status=lost&page=0')).toMatchObject({ status: 'open', page: 1 });
    expect(queryAt('/issues?page=two').page).toBe(1);
  });

  it('collects a repeated key into a list', () => {
    expect(queryAt('/issues?tags=ui&tags=bug').tags).toEqual(['ui', 'bug']);
    expect(queryAt('/issues?assignees=1&assignees=2').assignees).toEqual([1, 2]);
  });

  it('passes undeclared keys through as strings', () => {
    expect(queryAt('/issues?ref=42').ref).toBe('42');
  });
});
