import { createSignal, createStore } from 'solid-js';

// the app's own state, in solid's signals and a store. routes read it in data() and in guards, and run again
// when it changes
export const orgs = {
  acme: { name: 'Acme Corporation', region: 'us-east' },
  globex: { name: 'Globex', region: 'eu-west' },
};

const seed = [
  { id: 'ada', org: 'acme', name: 'Ada Lovelace', role: 'Engineer', access: 'admin' },
  { id: 'grace', org: 'acme', name: 'Grace Hopper', role: 'Compiler Lead', access: 'member' },
  { id: 'linus', org: 'acme', name: 'Linus Torvalds', role: 'Kernel', access: 'member' },
  { id: 'margaret', org: 'globex', name: 'Margaret Hamilton', role: 'Flight Software', access: 'admin' },
  { id: 'ken', org: 'globex', name: 'Ken Thompson', role: 'Unix', access: 'member' },
];

const people = {
  member: { id: 'bob', name: 'Bob Chen', role: 'member' },
  admin: { id: 'alice', name: 'Alice Rivera', role: 'admin' },
};

export const [user, setUser] = createSignal(null);
// a store, so a rename changes one name where it is shown and nothing around it
const [team, setTeam] = createStore({ members: seed });
export const members = () => team.members;
export const [removed, setRemoved] = createSignal([]);

export const signIn = (role) => setUser(role ? { ...people[role] } : null);

export const renameMember = (id, name) =>
  setTeam((draft) => {
    draft.members.find((member) => member.id === id).name = name;
  });

export const removeMember = (id) => {
  const gone = members().find((member) => member.id === id);
  if (gone) {
    setRemoved((list) => [{ ...gone }, ...list]);
    setTeam((draft) => {
      draft.members.splice(draft.members.findIndex((member) => member.id === id), 1);
    });
  }
};

export const restoreMember = () => {
  const [back, ...rest] = removed();
  if (back) {
    setRemoved(rest);
    setTeam((draft) => {
      draft.members.push(back);
    });
  }
};

export const addMember = (org) => {
  const count = members().length + 1;
  setTeam((draft) => {
    draft.members.push({ id: `new${count}`, org, name: `New Member ${count}`, role: 'Trial', access: 'member' });
  });
};
