import { escapeHTML } from '@semantic-ui/utils';

export function LoadingPage({ page = {}, params = {} } = {}) {
  const pathname = page.url ? new URL(page.url).pathname : '/';

  return `
    <div class="status-page status-loading" data-status-view="LoadingPage">
      <div class="spinner" aria-hidden="true"></div>
      <div class="status-code-pill status-loading-pill">status: 'loading'</div>
      <h2>Loading ${escapeHTML(page.route?.name ?? 'Route')} Cascade…</h2>
      <p>
        Resolving parallel async data slices for <code>${escapeHTML(pathname ?? '')}</code>
        (<code>org: ${escapeHTML(params.org ?? 'acme')}</code>).
      </p>
      <div class="timing-pipeline">
        <span class="timing-step">1. loadingDelay: <code>150ms</code></span>
        <span class="timing-sep">→</span>
        <span class="timing-step is-current">2. loadingMin: <code>200ms</code></span>
      </div>
    </div>
  `;
}

export default LoadingPage;
