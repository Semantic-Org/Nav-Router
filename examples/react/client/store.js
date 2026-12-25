import { getRouter } from '@nav-router/react';

// the app's own state, plain values the routes' data() reads when a navigation runs it
export const orgs = {
  acme: { name: 'Acme Corporation', region: 'us-east' },
  globex: { name: 'Globex', region: 'eu-west' },
};

export const members = [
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

// the router keeps the user. assigning another one checks the page on screen again, so somebody who signs
// out of a private page is sent to sign in, and nothing here has to reload it
export const signIn = (role) => {
  getRouter().user = people[role];
};

export const signOut = () => {
  getRouter().user = null;
};

const invoices = {
  acme: [{ id: 'INV-204', total: '$1,200' }, { id: 'INV-198', total: '$1,150' }],
  globex: [{ id: 'INV-201', total: '$860' }],
};

// a billing service that fails every other call, so there is an error page to see and to retry from
let calls = 0;
export const getInvoices = async (org) => {
  calls++;
  if (calls % 2) {
    throw new Error('The billing service did not answer.');
  }
  return invoices[org];
};
