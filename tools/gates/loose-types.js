// keeps the loose declarations in step with the full ones. TypeScript before 5.9 is handed types/loose/ in
// place of types/, and the two are written by hand. a name, a class member or a type parameter added to one
// and not the other compiles here and breaks for whoever is on an older TypeScript
//   node tools/gates/loose-types.js

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ENTRIES = [
  ['types/index.d.ts', 'types/loose/index.d.ts'],
  ['types/reactive-router.d.ts', 'types/loose/reactive-router.d.ts'],
  ['types/hydrate.d.ts', 'types/loose/hydrate.d.ts'],
  ['types/server.d.ts', 'types/loose/server.d.ts'],
];
const CORE = /^nav-router(\/(reactive|hydrate|server))?$/;

const read = (file) => readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const declarationFiles = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' || entry.name === 'loose' ? [] : declarationFiles(path);
    }
    return entry.name.endsWith('.d.ts') ? [path] : [];
  });

// the names inside `{ a, b as c, type d }`, as the importer or exporter knows them
const listed = (list, { local = false } = {}) =>
  list.split(',').map((entry) => {
    const parts = entry.trim().replace(/^type\s+/, '').split(/\s+as\s+/);
    return local ? parts[0] : parts.at(-1);
  }).filter(Boolean);

// the type parameters written after a name, by name: `<Options, Above extends Reads = AnyReads>` is two
const typeParameters = (text, from) => {
  if (text[from] !== '<') {
    return [];
  }
  const names = [];
  let depth = 0;
  let current = '';
  for (let index = from; index < text.length; index++) {
    const char = text[index];
    if (char === '<' || char === '(' || char === '[' || char === '{') {
      depth++;
      if (depth > 1) {
        current += char;
      }
      continue;
    }
    if (char === '>' && text[index - 1] !== '=') {
      depth--;
    }
    else if (char === ')' || char === ']' || char === '}') {
      depth--;
    }
    if (depth === 0 || (depth === 1 && char === ',')) {
      names.push(current.trim().replace(/^const\s+/, '').split(/[\s=]/)[0]);
      current = '';
      if (depth === 0) {
        break;
      }
      continue;
    }
    current += char;
  }
  return names;
};

// every `type`, `interface` and `class` a file declares, with its type parameters and, for a class, its members
const declarationsIn = (file) => {
  const text = read(file);
  const found = new Map();
  for (
    const match of text.matchAll(/^([ \t]*)(?:export\s+)?(?:declare\s+)?(type|interface|class)\s+([A-Za-z_$][\w$]*)/gm)
  ) {
    const [whole, indent, kind, name] = match;
    const after = match.index + whole.length;
    const declaration = { kind, file, parameters: typeParameters(text, after), members: null };
    if (kind === 'class') {
      const body = text.slice(after).match(/\{([\s\S]*?)\n\}/)?.[1] ?? '';
      declaration.members = new Set(
        [...body.matchAll(/^  (?:static |readonly |override |get |set )*([A-Za-z_$][\w$]*)[?(<:]/gm)].map((member) =>
          member[1]
        ),
      );
      declaration.members.delete('constructor');
    }
    found.set(`${indent.length ? 'inner' : 'top'}:${name}`, declaration);
  }
  return found;
};

// what an entry exports: the names it lists and the names it declares itself, each as a value or as a type alone
const exportsOf = (file) => {
  const text = read(file);
  const names = new Map();
  for (const [, typeOnly, list] of text.matchAll(/export\s+(type\s+)?\{([^}]*)\}/g)) {
    for (const entry of list.split(',').map((each) => each.trim()).filter(Boolean)) {
      names.set(listed(entry)[0], typeOnly || entry.startsWith('type ') ? 'type' : 'value');
    }
  }
  for (
    const [, kind, name] of text.matchAll(
      /^export\s+(?:declare\s+)?(type|interface|class|function|const)\s+([A-Za-z_$][\w$]*)/gm,
    )
  ) {
    names.set(name, kind === 'type' || kind === 'interface' ? 'type' : 'value');
  }
  return names;
};

const problems = [];
const counts = { names: 0, parameters: 0, members: 0, imported: 0, declared: 0 };

const full = new Map();
for (const file of declarationFiles('types')) {
  for (const [key, declaration] of declarationsIn(file)) {
    if (key.startsWith('top:')) {
      full.set(key.slice(4), declaration);
    }
  }
}
// every name any file of the full declarations exports, in the entry or not
const fullNames = new Set(declarationFiles('types').flatMap((file) => [...exportsOf(file).keys()]));
const loose = new Map();
// what each entry gives on an older TypeScript: 'nav-router' and 'nav-router/reactive' are two files, and a
// name in one is not importable from the other
const looseBySpecifier = new Map([
  ['nav-router', exportsOf(ENTRIES[0][1])],
  ['nav-router/reactive', exportsOf(ENTRIES[1][1])],
  ['nav-router/hydrate', exportsOf(ENTRIES[2][1])],
  ['nav-router/server', exportsOf(ENTRIES[3][1])],
]);
for (const [, looseEntry] of ENTRIES) {
  for (const [key, declaration] of declarationsIn(looseEntry)) {
    if (key.startsWith('top:')) {
      loose.set(key.slice(4), declaration);
    }
  }
}

// 1. every name the full entry exports is one the loose entry exports, as a value where it is a value, as an
// interface or a class where it is one, with as many type parameters, and a class has every member.
// and the loose entry exports no name the full declarations have dropped
for (const [fullEntry, looseEntry] of ENTRIES) {
  const inLoose = exportsOf(looseEntry);
  for (const name of [...inLoose.keys()].sort()) {
    if (!fullNames.has(name)) {
      problems.push(`${looseEntry} still exports ${name}, which the full declarations no longer have`);
    }
  }
  for (const [name, kind] of [...exportsOf(fullEntry)].sort()) {
    counts.names++;
    if (!inLoose.has(name)) {
      problems.push(`${looseEntry} does not export ${name}, which ${fullEntry} does`);
      continue;
    }
    if (kind === 'value' && inLoose.get(name) === 'type') {
      problems.push(
        `${name} is a value in ${fullEntry} and only a type in ${looseEntry}, so it cannot be imported and called`,
      );
    }
    const real = full.get(name);
    const other = loose.get(name);
    if (!real || !other) {
      continue;
    }
    if (real.kind !== 'type' && other.kind !== real.kind) {
      const article = real.kind === 'interface' ? 'an' : 'a';
      problems.push(
        `${name} is ${article} ${real.kind} in ${real.file} and a ${other.kind} in ${other.file}, so nothing can declare into it or extend it`,
      );
    }
    counts.parameters++;
    if (real.parameters.length !== other.parameters.length) {
      problems.push(
        `${name} takes ${real.parameters.length} type parameters in ${real.file} and ${other.parameters.length} in ${other.file}`,
      );
    }
    for (const member of real.members ?? []) {
      counts.members++;
      if (!other.members?.has(member)) {
        problems.push(`class ${name} has no ${member} in ${other.file}. It is declared in ${real.file}`);
      }
    }
  }
}

// 2. what the integrations and the plugins take from nav-router is in the loose entry too: each name they
// import, and each interface they declare into, with the same type parameters, or it cannot be merged
for (const file of [...declarationFiles('integrations'), ...declarationFiles('packages/plugins')]) {
  const text = read(file);
  for (const [, list, from] of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"]([^'"]+)['"]/g)) {
    if (!CORE.test(from)) {
      continue;
    }
    for (const name of listed(list, { local: true })) {
      counts.imported++;
      if (!looseBySpecifier.get(from).has(name)) {
        problems.push(
          `${file} imports ${name} from '${from}', and the loose declarations for '${from}' do not export it`,
        );
      }
    }
  }
  for (const [, from, body] of text.matchAll(/declare module ['"]([^'"]+)['"] \{([\s\S]*?)\n\}/g)) {
    if (!CORE.test(from)) {
      continue;
    }
    for (const match of body.matchAll(/^\s*interface\s+([A-Za-z_$][\w$]*)/gm)) {
      const name = match[1];
      const parameters = typeParameters(body, match.index + match[0].length);
      const other = loose.get(name);
      counts.declared++;
      if (!other || other.kind === 'type') {
        problems.push(
          `${file} declares into ${name}, and the loose declarations have no interface or class of that name`,
        );
      }
      else if (other.parameters.join(', ') !== parameters.join(', ')) {
        const here = `${name}<${parameters.join(', ')}>`;
        const there = `${name}<${other.parameters.join(', ')}>`;
        problems.push(`${file} declares into ${here}, and it is ${there} in ${other.file}`);
      }
    }
  }
}

if (problems.length) {
  console.error(`The loose declarations are out of step with the full ones in ${problems.length} places:`);
  problems.forEach((problem) => console.error(`  ${problem}`));
  console.error(`Both are written by hand. Change ${relative(root, join(root, 'types/loose'))} to match.`);
  process.exit(1);
}
console.log(
  `ok: ${counts.names} exported names, ${counts.parameters} sets of type parameters, ${counts.members} class members, `
    + `${counts.imported} imports and ${counts.declared} declared interfaces are the same in types/ and types/loose/`,
);
