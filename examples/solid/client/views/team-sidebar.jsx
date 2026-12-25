import { href } from '@nav-router/solid';
import { For, Repeat } from 'solid-js';

import { addMember, removed, restoreMember } from '../store.js';

export const TeamSidebar = (props) => (
  <div class='side-card'>
    <h4>
      Members <span class='count'>{props.data.members.length}</span>
    </h4>
    <ul class='list'>
      <For each={props.data.members}>
        {(member) => (
          <li>
            <a href={href('member', { org: member.org, id: member.id })} class='item'>
              <span class='dot' data-access={member.access}></span>
              {member.name}
            </a>
          </li>
        )}
      </For>
    </ul>
    <div class='side-actions'>
      <button type='button' onClick={() => addMember(props.params.org)}>Add member</button>
      <button type='button' onClick={restoreMember} disabled={removed().length === 0}>Restore removed</button>
    </div>
    <div class='filler'>
      <Repeat count={30}>{(index) => <p class='muted'>Scroll line {index + 1}</p>}</Repeat>
    </div>
  </div>
);
