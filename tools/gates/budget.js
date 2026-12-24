// checks measured bundle targets against ai/contributing/budget.md: size ceiling, per-PR limits, and dev prose stripping
//   node tools/gates/budget.js                                          check the working tree
//   node tools/gates/budget.js --base <dir> --title <title>             compare against another local checkout
//   node tools/gates/budget.js --head <dir> --base <dir> --json <dir>   measure head and base, writing head.json and base.json

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';

import { measureRows, printRows } from '../size.js';
import { isProse, literals, sourceLocator } from './prose.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const KILOBYTE = 1000;
const KIND = /^([A-Za-z]+(?:\/[A-Za-z]+)*)(?:\([^)]*\))?:/;
const BAND_NAMES = ['bug sized', 'small feature sized', 'feature sized', 'large feature sized'];

export const budget = parse(
  readFileSync(resolve(root, 'ai/contributing/budget.md'), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1],
);
if (!Number.isFinite(budget.ceiling)) {
  throw new Error("ai/contributing/budget.md is missing 'ceiling' in frontmatter");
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
        limit: fullLimit,
        headline: fullWeight,
        distance: fullWeight === null ? null : fullLimit - fullWeight,
        ok: fullWeight !== null && fullWeight <= fullLimit,
      },
    sizes: budget.sizes,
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

const kb = (bytes) => `${(bytes / KILOBYTE).toFixed(2)} kB`;
const signed = (bytes) => `${bytes > 0 ? '+' : ''}${bytes} B`;

function classifyDelta(delta, sizes) {
  if (delta < 0) { return 'shrank'; }
  if (delta === 0) { return 'unchanged'; }
  for (const name of BAND_NAMES) {
    const edge = Number(sizes?.[name]);
    if (Number.isFinite(edge) && delta < edge) { return name; }
  }
  return 'over the PR limit';
}

export function evaluate(head, base = null, title = '') {
  const failures = [];
  const brokenHead = head.rows.filter((row) => row.error);
  const brokenBase = base ? base.rows.filter((row) => row.error) : [];

  for (const row of brokenHead) {
    failures.push(`build failed (${row.label}): ${row.error}`);
  }
  for (const row of brokenBase) {
    failures.push(`base build failed (${row.label}): ${row.error}`);
  }

  const { headline, limit, distance, ok: underCeiling } = head.ceiling;
  const ceilingLine = headline === null
    ? `ceiling check failed: headline target did not build`
    : underCeiling
    ? `${kb(headline)} / ${kb(limit)} ceiling (${distance} B left)`
    : `${kb(headline)} / ${kb(limit)} ceiling (${-distance} B over)`;
  if (!underCeiling) {
    failures.push(
      headline === null
        ? 'headline bundle did not build'
        : `core is ${-distance} B over the ${kb(limit)} ceiling`,
    );
  }

  let fullCeilingLine = '';
  if (head.fullCeiling) {
    const { headline: fullWt, limit: fullLim, distance: fullDist, ok: fullOk } = head.fullCeiling;
    fullCeilingLine = fullWt === null
      ? `full ceiling check failed: nav-router (full) did not build`
      : fullOk
      ? `${kb(fullWt)} / ${kb(fullLim)} full ceiling (${fullDist} B left)`
      : `${kb(fullWt)} / ${kb(fullLim)} full ceiling (${-fullDist} B over)`;
    if (!fullOk) {
      failures.push(
        fullWt === null
          ? 'nav-router (full) bundle did not build'
          : `nav-router (full) is ${-fullDist} B over the ${kb(fullLim)} ceiling`,
      );
    }
  }

  let deltaLine = '';
  if (base && headline !== null && base.ceiling.headline !== null) {
    const delta = headline - base.ceiling.headline;
    const band = classifyDelta(delta, head.sizes);
    const kind = KIND.exec(title)?.[1] ?? '';
    const bugLimit = Number(head.sizes?.['bug sized']);
    const maxLimit = Number(head.sizes?.['large feature sized']);
    deltaLine = `core delta: ${signed(delta)} Brotli (${band}, ${kb(base.ceiling.headline)} -> ${kb(headline)})`;
    if (Number.isFinite(maxLimit) && delta >= maxLimit) {
      failures.push(`core grew ${delta} B Brotli (over the ${maxLimit} B PR limit)`);
    }
    else if (kind === 'Bug' && Number.isFinite(bugLimit) && delta >= bugLimit) {
      failures.push(`Bug PR grew core ${delta} B Brotli (over the ${bugLimit} B bug fix limit)`);
    }
  }

  const stripNote = head.strip.ok
    ? 'strip check passed'
    : head.strip.error
    ? `strip check failed (${head.strip.error})`
    : head.strip.unstrippedDevFlag?.length
    ? `strip check failed (unstripped __DEV__ in ${
      head.strip.unstrippedDevFlag.join(', ')
    }; use src/internal-helpers/environment.js)`
    : !head.strip.present
    ? 'strip check failed (no dev messages found in development build)'
    : 'strip check failed (dev messages survived in production build)';
  if (!head.strip.ok) { failures.push(stripNote); }

  const proseNote = head.prose.ok
    ? 'no prose outside the allowlist'
    : `${head.prose.leaked.length} prose literal(s) outside the allowlist`;
  if (!head.prose.ok) {
    const items = head.prose.leaked.map((item) => `  - "${item.text}" (${item.at}) [${item.bundles.join(', ')}]`);
    failures.push([proseNote, ...items].join('\n'));
  }

  return {
    ok: failures.length === 0,
    ceilingLine,
    fullCeilingLine,
    checksLine: `${stripNote} · ${proseNote}`,
    deltaLine,
    failures,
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

  const result = evaluate(head, base, args.title);
  printRows(head.rows);
  console.log(result.ceilingLine);
  if (result.fullCeilingLine) { console.log(result.fullCeilingLine); }
  console.log(result.checksLine);
  if (result.deltaLine) { console.log(result.deltaLine); }
  for (const text of head.prose.stale) { console.warn(`stale prose entry in ai/contributing/budget.md: "${text}"`); }
  if (!result.ok) {
    console.error(`\nBudget gate failed:\n${result.failures.map((item) => `- ${item}`).join('\n')}\n`);
    console.error('See ai/contributing/budget.md for budget rules and ceiling policy.\n');
    process.exitCode = 1;
  }
  else {
    console.log('\nWithin budget.\n');
  }
}
