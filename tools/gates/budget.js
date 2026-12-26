// checks measured bundle targets against ai/contributing/budget.md: size ceiling, per-PR limits, and dev prose stripping
//   node tools/gates/budget.js                                          check the working tree
//   node tools/gates/budget.js --base <dir> --title <title>             compare against another local checkout
//   node tools/gates/budget.js --head <dir> --base <dir> --json <dir>   measure head and base, writing head.json and base.json

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';

import { buildReport } from '../ci/bundle/reporter.js';
import { integrationSpecs, measureRows, pluginNames, printRows, rowsFrom } from '../size.js';
import { isProse, literals, sourceLocator } from './prose.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export const budget = parse(
  readFileSync(resolve(root, 'ai/contributing/budget.md'), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1],
);
if (!Number.isFinite(budget.ceiling)) {
  throw new Error("ai/contributing/budget.md is missing 'ceiling' in frontmatter");
}

// `budgets` gives a package a budget of its own in Brotli bytes, by the label of its row, apart from core's ceiling
// and bands. A label with no number keeps the package's place until one is settled
const budgets = budget.budgets ?? {};
const packaged = rowsFrom(pluginNames(root), integrationSpecs(root)).filter((row) => row.part === 'package');
for (const [label, limit] of Object.entries(budgets)) {
  if (!packaged.some((row) => row.label === label)) {
    throw new Error(
      `ai/contributing/budget.md: 'budgets' names '${label}', which is not a package row in tools/size.js`,
    );
  }
  if (limit !== null && !(Number.isFinite(limit) && limit > 0)) {
    throw new Error(
      `ai/contributing/budget.md: the budget of '${label}' is '${limit}'. Give a number of bytes or leave it empty`,
    );
  }
}

export async function checkTree(dir = root) {
  const { rows, builds } = await measureRows(resolve(dir));
  const headline = rows.find((row) => row.part === 'headline');
  const allPlugins = rows.find((row) => row.label === 'core + all plugins') ?? headline;
  const overhead = rows.find((row) => row.part === 'overhead');
  const allowed = new Set((budget.prose ?? []).map(({ text }) => text));

  // verify dev-gated code appears in development builds, folds out of production builds under NODE_ENV alone,
  // and leaves no unstripped __DEV__ probes (e.g. from @semantic-ui/utils isDevelopment) in core or any plugin
  const production = builds[allPlugins.label];
  const development = builds[overhead.label];
  const scanned = rows.filter((row) => row.part === 'headline' || row.part === 'plugin');
  const unstrippedDevFlag = [];
  for (const { label, beside } of scanned.filter((row) => builds[row.label])) {
    if (builds[label].text.includes('__DEV__') && !(beside && builds[beside]?.text.includes('__DEV__'))) {
      unstrippedDevFlag.push(label);
    }
  }
  const strip = { present: false, folded: false, unstrippedDevFlag };
  if (production && development) {
    const shipped = new Set(literals(production.text).map(({ text }) => text));
    const devLiterals = [...new Set(literals(development.text).map(({ text }) => text))];
    const foldedOut = devLiterals.filter((text) => !shipped.has(text));
    strip.present = devLiterals.length > 0 && development.min > production.min;
    strip.folded = foldedOut.length > 0;
  }
  else {
    strip.error = `${(production ? overhead : allPlugins).label} did not build`;
  }
  strip.ok = strip.present && strip.folded && unstrippedDevFlag.length === 0;

  // scan production core and plugin bundles for surviving English prose literals
  const survivors = new Map();
  const held = {};
  for (const { label, beside } of scanned.filter((row) => builds[row.label])) {
    const { text, map } = builds[label];
    const locate = sourceLocator(map, text);
    held[label] = new Set();
    for (const { text: literal, offset } of literals(text)) {
      if (!isProse(literal)) { continue; }
      const found = locate(offset);
      const at = found ? `${found.file}:${found.line}:${found.column}` : 'no source mapping';
      const key = `${literal}\n${at}`;
      held[label].add(key);
      // attribute literals already present in core to core rather than repeating them on each plugin
      if (held[beside]?.has(key)) { continue; }
      if (survivors.has(key)) { survivors.get(key).bundles.push(label); }
      else { survivors.set(key, { text: literal, at, bundles: [label] }); }
    }
  }
  const skipped = scanned.filter((row) => !builds[row.label]).map((row) => row.label);
  const leaked = [...survivors.values()].filter((survivor) => !allowed.has(survivor.text));
  const carried = new Set([...survivors.values()].map((survivor) => survivor.text));
  const stale = skipped.length ? [] : [...allowed].filter((text) => !carried.has(text));

  const weight = headline.sizes?.br ?? null;
  const fullRow = rows.find((row) => row.label === 'nav-router (full)');
  const fullWeight = fullRow?.sizes?.br ?? null;
  const fullLimit = Number.isFinite(budget.fullCeiling) ? budget.fullCeiling : null;
  return {
    ceiling: {
      limit: budget.ceiling,
      headline: weight,
      distance: weight === null ? null : budget.ceiling - weight,
      ok: weight !== null && weight <= budget.ceiling,
    },
    fullCeiling: fullLimit === null
      ? null
      : {
        label: 'nav-router (full)',
        limit: fullLimit,
        headline: fullWeight,
        distance: fullWeight === null ? null : fullLimit - fullWeight,
        ok: fullWeight !== null && fullWeight <= fullLimit,
      },
    sizes: budget.sizes,
    budgets,
    strip,
    prose: {
      ok: leaked.length === 0 && skipped.length === 0,
      survivors: [...survivors.values()],
      leaked,
      stale,
      skipped,
    },
    rows,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: args } = parseArgs({
    options: {
      head: { type: 'string', default: root },
      base: { type: 'string' },
      title: { type: 'string', default: '' },
      json: { type: 'string' },
    },
  });
  const head = await checkTree(args.head);
  const base = args.base ? await checkTree(args.base) : null;
  if (args.json) {
    mkdirSync(args.json, { recursive: true });
    writeFileSync(resolve(args.json, 'head.json'), `${JSON.stringify(head)}\n`);
    if (base) { writeFileSync(resolve(args.json, 'base.json'), `${JSON.stringify(base)}\n`); }
  }

  // evaluate through buildReport() so local runs and CI status checks match the PR comment verdict
  const report = buildReport({ measurements: { head, base: base ?? head, changed: {} }, head: { msg: args.title } });
  const red = report.state === 'red';
  printRows(head.rows);
  console.log(report.summary.ceiling);
  for (const line of report.summary.packages) { console.log(line); }
  console.log(report.summary.checks);
  for (const text of head.prose.stale) { console.warn(`stale prose entry in ai/contributing/budget.md: "${text}"`); }
  if (red) {
    console.error(`\n${report.title}\n\n${report.body}\n`);
    if (report.reason.startsWith('over')) {
      console.error('See ai/contributing/budget.md for budget rules and ceiling policy.\n');
    }
    if (process.env.GITHUB_ACTIONS) { console.log(`::error::${report.sentence}`); }
  }
  else {
    const moved = base && report.rows.some((row) => row.changed);
    console.log(`\n${moved ? `${report.sentence}\n` : ''}Within budget.\n`);
  }
  process.exitCode = red ? 1 : 0;
}
