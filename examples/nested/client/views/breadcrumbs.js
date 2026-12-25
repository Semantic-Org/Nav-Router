import { html } from 'nav-router';

export function Breadcrumbs({ page }) {
  // the page's titles are nearest first, a trail reads root first
  const titles = (page.titles ?? []).toReversed();
  if (!titles.length) {
    return '';
  }
  return html`
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      ${
    titles.map((title, index) =>
      html`
        ${index > 0 && html`<span class="crumb-sep">/</span>`}
        <span class="crumb ${index === titles.length - 1 ? 'crumb-current' : ''}">${title}</span>
      `
    )
  }
    </nav>
  `;
}

export default Breadcrumbs;
