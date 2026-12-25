const teams = { acme: 'Acme', globex: 'Globex' };

const members = [
  { id: 'ada', org: 'acme', name: 'Ada Park', role: 'Engineer', followers: 12 },
  { id: 'mo', org: 'acme', name: 'Mo Reyes', role: 'Designer', followers: 8 },
  { id: 'lin', org: 'globex', name: 'Lin Osei', role: 'Research', followers: 21 },
  { id: 'sam', org: 'globex', name: 'Sam Novak', role: 'Support', followers: 5 },
];

export async function getTeam(org) {
  return teams[org] ? { name: teams[org], members: members.filter((member) => member.org === org) } : null;
}

export async function getMember(org, id) {
  const member = members.find((member) => member.org === org && member.id === id);
  return member ? { ...member } : null;
}

export async function follow(id) {
  members.find((member) => member.id === id).followers += 1;
}
