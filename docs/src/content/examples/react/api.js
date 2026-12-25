// Stands in for your server. Each answer takes a moment, as a real one would.
const teams = { acme: 'Acme', globex: 'Globex' };

const members = [
  { id: 'ada', org: 'acme', name: 'Ada Park', role: 'Engineer', followers: 12 },
  { id: 'mo', org: 'acme', name: 'Mo Reyes', role: 'Designer', followers: 8 },
  { id: 'lin', org: 'globex', name: 'Lin Osei', role: 'Research', followers: 21 },
  { id: 'sam', org: 'globex', name: 'Sam Novak', role: 'Support', followers: 5 },
];

const answer = (value) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), 180));

export const getTeam = (org) =>
  answer(teams[org] ? { name: teams[org], members: members.filter((member) => member.org === org) } : null);

export const getMember = (org, id) => answer(members.find((member) => member.org === org && member.id === id) ?? null);

export const follow = (id) => {
  members.find((member) => member.id === id).followers += 1;
  return answer();
};
