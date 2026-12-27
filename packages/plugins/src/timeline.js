import { Router } from 'nav-router';
import { measureTimeline } from './helpers/timeline.js';

import { isDevelopment } from 'nav-router/internal/environment';

// draws navigation and cascade spans on the devtools performance panel.
// every entry point is throw-safe, and tooltip prose folds at the callsite in production builds
Router.defaults.timelineGroup ??= 'router';
const proto = Router.prototype;
const { start, intercepted, settled, failed, runGuards, runData, renderPage, evaluateData, stop } = proto;

const routeLabel = (target) => target?.route?.name || target?.pathname || target?.url || 'unknown';

const detail = (router, track, color, properties, tooltipText = 0) => ({
  trackGroup: router.config.timelineGroup,
  track,
  color,
  ...(properties?.length ? { properties } : {}),
  tooltipText,
});

proto.closeNavigationSpan = function(status, color, tooltipText = 0) {
  const span = this.navigationSpan;
  if (!span) {
    return;
  }
  this.navigationSpan = null;
  const { label, type } = span;
  span.close({
    detail: () =>
      detail(this, 'navigation', color, [['route', label], ['type', type], ['status', status]], tooltipText),
  });
};

proto.start = async function(...args) {
  const close = measureTimeline('router:start');
  try {
    const result = await start.apply(this, args);
    const label = routeLabel(this.page);
    close({
      detail: () =>
        detail(
          this,
          'navigation',
          'primary',
          [['route', label], ['status', this.page?.status ?? 'ok']],
          isDevelopment ? `Initial load (${label})` : 0,
        ),
    });
    return result;
  }
  catch (error) {
    close({ detail: () => detail(this, 'navigation', 'error') });
    throw error;
  }
};

proto.intercepted = function(matched, event) {
  const label = routeLabel(matched);
  if (this.navigationSpan) {
    this.closeNavigationSpan('aborted', 'tertiary', isDevelopment ? `Aborted ${this.navigationSpan.label}` : 0);
  }
  this.navigationSpan = {
    label,
    type: event?.navigationType ?? 'push',
    signal: event?.signal ?? null,
    close: measureTimeline(`router:navigate ${label}`),
  };
  return intercepted.call(this, matched, event);
};

proto.settled = function(event) {
  if (this.navigationSpan) {
    const status = this.page?.status ?? 'ok';
    this.closeNavigationSpan(status, 'primary', isDevelopment ? `Settled ${this.navigationSpan.label}` : 0);
  }
  return settled.call(this, event);
};

proto.failed = function(error, event) {
  const span = this.navigationSpan;
  if (span && (!event?.signal || !span.signal || span.signal === event.signal)) {
    const aborted = error?.name === 'AbortError';
    this.closeNavigationSpan(
      aborted ? 'aborted' : 'error',
      aborted ? 'tertiary' : 'error',
      isDevelopment ? (aborted ? `Aborted ${span.label}` : (error?.message || String(error))) : 0,
    );
  }
  return failed.call(this, error, event);
};

proto.runGuards = async function(matched, navigation) {
  const label = routeLabel(matched);
  const close = measureTimeline('router:guards');
  try {
    const outcome = await runGuards.call(this, matched, navigation);
    close({
      detail: () =>
        detail(this, 'cascade', outcome ? 'secondary' : 'primary', [['route', label], [
          'outcome',
          outcome?.status ?? 'allow',
        ]], isDevelopment ? `Guards (${label})` : 0),
    });
    return outcome;
  }
  catch (error) {
    close({ detail: () => detail(this, 'cascade', 'error', [['route', label]]) });
    throw error;
  }
};

proto.runData = async function(matched, navigation) {
  const label = routeLabel(matched);
  const close = measureTimeline('router:data');
  try {
    const outcome = await runData.call(this, matched, navigation);
    close({
      detail: () =>
        detail(this, 'cascade', outcome?.status === 'ok' ? 'primary' : 'secondary', [['route', label], [
          'status',
          outcome?.status ?? 'ok',
        ]], isDevelopment ? `Data (${label})` : 0),
    });
    return outcome;
  }
  catch (error) {
    close({ detail: () => detail(this, 'cascade', 'error', [['route', label]]) });
    throw error;
  }
};

proto.renderPage = async function(setPage, event = null) {
  let page = null;
  const close = measureTimeline('router:render');
  try {
    page = await renderPage.call(this, setPage, event);
    return page;
  }
  finally {
    const status = page?.status ?? 'overtaken';
    close({
      detail: () => detail(this, 'cascade', 'primary', [['status', status]], isDevelopment ? `Render (${status})` : 0),
    });
  }
};

// data() that ran again on a reactive router. changed is what lands its later answer, handed in at this seam
proto.evaluateData = function(route, fn, context, { changed } = {}) {
  const label = route?.name || route?.path || 'activeRoute';
  const measured = changed && (async (value) => {
    const close = measureTimeline('router:recompute');
    try {
      return await changed(value);
    }
    finally {
      close({
        detail: () =>
          detail(this, 'cascade', 'tertiary', [['route', label]], isDevelopment ? `Recompute (${label})` : 0),
      });
    }
  });
  return evaluateData.call(this, route, fn, context, { changed: measured });
};

proto.stop = function() {
  if (this.navigationSpan) {
    this.closeNavigationSpan('aborted', 'tertiary', isDevelopment ? `Aborted ${this.navigationSpan.label}` : 0);
  }
  return stop.call(this);
};
