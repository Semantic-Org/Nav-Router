import { capitalize } from '@semantic-ui/utils';
import { html } from 'nav-router';

import { MEMBERS } from '../../data.js';

export function TeamOverviewPage({ data = {}, params = {}, query = {} } = {}) {
  const org = params.org || 'acme';
  const tab = params.tab || 'overview';
  const compact = Boolean(query.compact);
  const members = data.members ?? Object.values(MEMBERS);
  const nextCompactHref = compact
    ? `/team/${org}/${tab}`
    : `/team/${org}/${tab}?compact=true`;

  return html`
    <div class="team-page team-overview-page" data-tab="${tab}" data-compact="${String(compact)}">
      <div class="page-toolbar">
        <div>
          <span class="eyebrow">Index Route · <code>/team/:org/:tab</code></span>
          <h3>Team ${org.toUpperCase()} — ${capitalize(tab)}</h3>
          <p class="toolbar-note">
            Allowed <code>:tab</code> values: <code>overview</code>, <code>members</code>, <code>activity</code>.
            Query <code>compact</code> coerced to boolean: <code id="compact-query-value">${String(compact)}</code>.
          </p>
        </div>

        <div class="query-controls">
          <a href="${nextCompactHref}" class="btn ${compact ? 'btn-primary' : ''}" id="toggle-compact-link">
            ${compact ? 'Disable ?compact=true' : 'Enable ?compact=true'}
          </a>
          <label class="focus-test-control" title="Typing or toggling updates ?compact without losing input focus or resetting scroll">
            <span>Focus-safe query toggle:</span>
            <input
              type="text"
              id="query-focus-input"
              data-preserve-focus="true"
              placeholder="Type here &amp; toggle ?compact…"
              class="input-compact"
            />
            <button type="button" class="btn-chip" data-toggle-compact="true">
              Toggle ?compact (${String(compact)})
            </button>
          </label>
        </div>
      </div>

      ${
    tab === 'overview'
      ? html`
        <div class="kpi-strip">
          <div class="kpi-box">
            <span class="kpi-label">Organization</span>
            <strong class="kpi-val">${org.toUpperCase()}</strong>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Roster Size</span>
            <strong class="kpi-val">${String(members.length)} members</strong>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Layout Mode</span>
            <strong class="kpi-val">${compact ? 'Compact Rows' : 'Detailed Cards'}</strong>
          </div>
        </div>
      `
      : ''
  }

      ${
    tab === 'activity'
      ? html`
        <div class="activity-feed ${compact ? 'is-compact' : ''}">
          ${
        members.map((member) =>
          html`
            <div class="activity-row">
              <div class="activity-meta">
                <a href="/team/${org}/${member.id}" class="member-link">
                  <strong>${member.name}</strong>
                </a>
                <span class="badge ${
            member.access === 'admin' ? 'badge-admin' : 'badge-member'
          }">${member.access}</span>
                <span class="muted">${member.team}</span>
              </div>
              <p class="activity-text">${member.activity}</p>
            </div>
          `
        )
      }
        </div>
      `
      : html`
        <div class="members-collection ${compact ? 'members-compact-table' : 'members-card-grid'}">
          ${
        members.map((member) => (compact
          ? html`
            <div class="member-compact-row">
              <a href="/team/${org}/${member.id}" class="member-link">
                <strong>${member.name}</strong>
                <span class="muted">${member.handle}</span>
              </a>
              <span class="muted">${member.role}</span>
              <span class="badge ${member.access === 'admin' ? 'badge-admin' : 'badge-member'}">${member.access}</span>
              <a href="/team/${org}/${member.id}?section=commits" class="btn-tiny">Commits →</a>
            </div>
          `
          : html`
            <article class="member-card">
              <div class="member-card-top">
                <div>
                  <h4>
                    <a href="/team/${org}/${member.id}" class="member-link">${member.name}</a>
                  </h4>
                  <span class="member-role">${member.role} · ${member.team}</span>
                </div>
                <span class="badge ${
            member.access === 'admin' ? 'badge-admin' : 'badge-member'
          }">${member.access}</span>
              </div>
              <p class="member-bio">${member.bio}</p>
              <div class="member-card-footer">
                <span class="muted">${member.location}</span>
                <div class="card-links">
                  <a href="/team/${org}/${member.id}" class="btn-tiny">Profile</a>
                  <a href="/team/${org}/${member.id}?section=commits" class="btn-tiny">Commits</a>
                  <a href="/team/${org}/${member.id}?section=permissions" class="btn-tiny">Permissions</a>
                </div>
              </div>
            </article>
          `)
        )
      }
        </div>
      `
  }
    </div>
  `;
}

export default TeamOverviewPage;
