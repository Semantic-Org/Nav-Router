import { html } from 'nav-router';

export function LoadingPage({ page = {}, params = {} } = {}) {
  const pathname = page.url ? new URL(page.url).pathname : '/';

  return html`
    <div class="status-page status-loading" data-status-view="LoadingPage">
      <div class="spinner" aria-hidden="true"></div>
      <div class="status-code-pill status-loading-pill">status: 'loading'</div>
      <h2>Loading ${page.route?.name ?? 'Route'} Cascade…</h2>
      <p>
        Resolving parallel async data slices for <code>${pathname ?? ''}</code>
        (<code>org: ${params.org ?? 'acme'}</code>).
      </p>
      <div class="timing-pipeline">
        <span class="timing-step">1. loadingDelay: <code>200ms</code></span>
        <span class="timing-sep">→</span>
        <span class="timing-step is-current">2. loadingMin: <code>100ms</code></span>
      </div>
    </div>
  `;
}

export default LoadingPage;
