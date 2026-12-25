import { html } from 'nav-router';

import { MEMBERS } from '../../data.js';

export function MemberPage({ data = {}, params = {}, query = {} } = {}) {
  const org = params.org || 'acme';
  const member = data.member ?? MEMBERS[params.userId] ?? {
    id: params.userId,
    name: 'Unknown Member',
    role: 'N/A',
    access: 'member',
    team: 'Unknown',
    location: 'Unknown',
    bio: '',
    commits: [],
    permissions: [],
  };
  const section = query.section || 'profile';

  return html`
    <div class="team-page member-page" data-member-id="${member.id}" data-section="${section}">
      <div class="member-header-card">
        <div class="member-header-main">
          <span class="eyebrow">Member Route · <code>/team/:org/:userId</code></span>
          <div class="member-title-line">
            <h3>${member.name}</h3>
            <span class="muted">${member.handle ?? `@${member.id}`}</span>
            <span class="badge ${member.access === 'admin' ? 'badge-admin' : 'badge-member'}">${member.access}</span>
          </div>
          <p class="member-sub">${member.role} · ${member.team} · ${member.location}</p>
        </div>

        <div class="member-nav-actions">
          <a href="/team/${org}/members" class="btn">← All Members</a>
          <a href="/team/${org}/unknown-user" class="btn btn-danger">Test 404 Member</a>
        </div>
      </div>

      <div class="section-subtabs" role="tablist" aria-label="Member Section Query Tabs">
        <a href="/team/${org}/${member.id}?section=profile" class="subtab ${section === 'profile' ? 'is-active' : ''}">
          Profile (<code>?section=profile</code>)
        </a>
        <a href="/team/${org}/${member.id}?section=commits" class="subtab ${section === 'commits' ? 'is-active' : ''}">
          Commits (<code>?section=commits</code>)
        </a>
        <a href="/team/${org}/${member.id}?section=permissions" class="subtab ${
    section === 'permissions' ? 'is-active' : ''
  }">
          Permissions (<code>?section=permissions</code>)
        </a>
        <a href="/team/${org}/${member.id}?section=invalid-value" class="subtab" title="Invalid value falls back to default 'profile'">
          Test Invalid Query (<code>?section=invalid-value</code>)
        </a>
      </div>

      <div class="member-section-body">
        ${
    section === 'commits'
      ? html`
          <div class="commits-list">
            <h4>Recent Commits by ${member.name}</h4>
            ${
        (member.commits ?? []).map((commit) =>
          html`
              <div class="commit-row">
                <code class="commit-sha">${commit.sha}</code>
                <span class="commit-msg">${commit.message}</span>
                <span class="commit-meta">${commit.branch} · ${commit.time}</span>
              </div>
            `
        )
      }
          </div>
        `
      : (section === 'permissions'
        ? html`
          <div class="permissions-list">
            <h4>Access Matrix for ${member.name}</h4>
            ${
          (member.permissions ?? []).map((perm) =>
            html`
              <div class="permission-row">
                <div>
                  <code>${perm.scope}</code>
                  <p class="muted">${perm.description}</p>
                </div>
                <span class="badge ${perm.level === 'No Access' ? 'badge-anon' : 'badge-admin'}">${perm.level}</span>
              </div>
            `
          )
        }
          </div>
        `
        : html`
          <div class="profile-details">
            <h4>Biography &amp; Responsibilities</h4>
            <p>${member.bio}</p>
            <div class="profile-meta-grid">
              <div class="meta-item">
                <span class="meta-label">User ID Param</span>
                <code>${member.id}</code>
              </div>
              <div class="meta-item">
                <span class="meta-label">Primary Team</span>
                <strong>${member.team}</strong>
              </div>
              <div class="meta-item">
                <span class="meta-label">Location</span>
                <strong>${member.location}</strong>
              </div>
              <div class="meta-item">
                <span class="meta-label">Active Section Query</span>
                <code>${section}</code>
              </div>
            </div>
          </div>
        `)
  }
      </div>
    </div>
  `;
}

export default MemberPage;
