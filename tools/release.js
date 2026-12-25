// verifies lockstep versions, bumps all packages together, generates changelog notes, and publishes in dependency order

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs as nodeParseArgs } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const REPO_URL = 'https://github.com/Semantic-Org/Nav-Router';
const SHIPPED_PATH_RE = /^(src\/|types\/|packages\/|integrations\/)/;
const CHANGELOG_HEADING_RE = (version) =>
  new RegExp(`^## v${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\b|\\s|$)`, 'm');

const USAGE = [
  'usage: node tools/release.js <check|bump|notes|publish> [options]',
  '  check   [--strict] [--allow-dirty] [--allow-branch] [--offline]',
  '  bump    <patch|minor|major|x.y.z> [--dry-run] [--no-notes]',
  '  notes   [--write] [--extract] [--from=<tag>] [--dry-run]',
  '  publish [--publish] [--dry-run] [--offline] [--otp=123456] [--tag=latest] [--resume] [--skip-checks] [--allow-dirty] [--allow-branch] [--no-release] [--yes]',
  '          (publish runs as a dry run by default; pass --publish to actually publish, tag, and release)',
].join('\n');

const COMMAND_OPTIONS = {
  check: {
    strict: { type: 'boolean', default: false },
    'allow-dirty': { type: 'boolean', default: false },
    'allow-branch': { type: 'boolean', default: false },
    offline: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
  bump: {
    'dry-run': { type: 'boolean', default: false },
    'no-notes': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
  notes: {
    write: { type: 'boolean', default: false },
    extract: { type: 'boolean', default: false },
    from: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
  publish: {
    publish: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    offline: { type: 'boolean', default: false },
    resume: { type: 'boolean', default: false },
    'skip-checks': { type: 'boolean', default: false },
    'allow-dirty': { type: 'boolean', default: false },
    'allow-branch': { type: 'boolean', default: false },
    'no-release': { type: 'boolean', default: false },
    yes: { type: 'boolean', default: false },
    tag: { type: 'string' },
    otp: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
};

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

// discover publishable packages in dependency order: nav-router first, then core alias, plugins, and integrations
export function discoverPackages(dir = root) {
  const packages = [
    { name: 'nav-router', dir: '.', scoped: false },
    { name: '@nav-router/core', dir: 'packages/core', scoped: true, exactCoreDep: true },
    { name: '@nav-router/plugins', dir: 'packages/plugins', scoped: true, exactCorePeer: true },
    { name: '@nav-router/polyfill', dir: 'packages/polyfill', scoped: true },
  ];
  const integrationsDir = resolve(dir, 'integrations');
  if (existsSync(integrationsDir)) {
    const entries = readdirSync(integrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(resolve(integrationsDir, entry.name, 'package.json')))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const pkg = readJson(resolve(integrationsDir, entry.name, 'package.json'));
      if (pkg.private) { continue; }
      packages.push({
        name: pkg.name,
        dir: `integrations/${entry.name}`,
        scoped: pkg.name.startsWith('@'),
        exactCorePeer: true,
      });
    }
  }
  return packages;
}

// private workspace consumers (examples/*, docs) whose internal workspace dependencies must move with a version bump
export function discoverConsumers(dir = root) {
  const consumers = [];
  const examplesDir = resolve(dir, 'examples');
  if (existsSync(examplesDir)) {
    const entries = readdirSync(examplesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(resolve(examplesDir, entry.name, 'package.json')))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      consumers.push(`examples/${entry.name}/package.json`);
    }
  }
  if (existsSync(resolve(dir, 'docs/package.json'))) {
    consumers.push('docs/package.json');
  }
  return consumers;
}

export function parseSemver(value) {
  if (typeof value !== 'string') { return null; }
  const match = value.match(SEMVER_RE);
  if (!match) { return null; }
  const pre = match[4] ? match[4].split('.') : [];
  if (pre.some((id) => /^0\d+$/.test(id))) { return null; }
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre, raw: value };
}

export function compareSemver(a, b) {
  const left = typeof a === 'string' ? parseSemver(a) : a;
  const right = typeof b === 'string' ? parseSemver(b) : b;
  if (!left || !right) {
    throw new Error(`invalid semver comparison: '${a}' vs '${b}'`);
  }
  for (const field of ['major', 'minor', 'patch']) {
    if (left[field] !== right[field]) { return left[field] > right[field] ? 1 : -1; }
  }
  if (!left.pre.length && !right.pre.length) { return 0; }
  if (!left.pre.length) { return 1; }
  if (!right.pre.length) { return -1; }
  const limit = Math.max(left.pre.length, right.pre.length);
  for (let i = 0; i < limit; i++) {
    if (i >= left.pre.length) { return -1; }
    if (i >= right.pre.length) { return 1; }
    const l = left.pre[i];
    const r = right.pre[i];
    if (l === r) { continue; }
    const lNum = /^\d+$/.test(l);
    const rNum = /^\d+$/.test(r);
    if (lNum && rNum) { return Number(l) > Number(r) ? 1 : -1; }
    if (lNum !== rNum) { return lNum ? -1 : 1; }
    return l > r ? 1 : -1;
  }
  return 0;
}

export function nextVersion(current, target) {
  const parsed = parseSemver(current);
  if (!parsed) {
    throw new Error(`current package.json version '${current}' is not valid semver`);
  }
  const candidate = target === 'patch'
    ? (parsed.pre.length
      ? `${parsed.major}.${parsed.minor}.${parsed.patch}`
      : `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`)
    : target === 'minor'
    ? (parsed.pre.length && parsed.patch === 0
      ? `${parsed.major}.${parsed.minor}.0`
      : `${parsed.major}.${parsed.minor + 1}.0`)
    : target === 'major'
    ? (parsed.pre.length && parsed.minor === 0 && parsed.patch === 0
      ? `${parsed.major}.0.0`
      : `${parsed.major + 1}.0.0`)
    : target;
  if (!parseSemver(candidate)) {
    throw new Error(`'${target}' is not a valid semver version or bump keyword (patch, minor, major)`);
  }
  if (compareSemver(candidate, current) <= 0) {
    throw new Error(`target version ${candidate} must be greater than current version ${current}`);
  }
  return candidate;
}

export function checkLockstep(dir = root) {
  const findings = [];
  const packages = discoverPackages(dir);
  const packageNames = new Set(packages.map((spec) => spec.name));
  const { version } = readJson(resolve(dir, 'package.json'));

  if (!parseSemver(version)) {
    findings.push(`package.json: version '${version}' is not valid semver`);
  }

  for (const spec of packages) {
    const pkgDir = resolve(dir, spec.dir);
    const manifestPath = resolve(pkgDir, 'package.json');
    const label = spec.dir === '.' ? 'package.json' : `${spec.dir}/package.json`;
    if (!existsSync(manifestPath)) {
      findings.push(`${label}: missing manifest`);
      continue;
    }
    const pkg = readJson(manifestPath);
    if (pkg.name !== spec.name) {
      findings.push(`${label}: expected name '${spec.name}', found '${pkg.name}'`);
    }
    if (pkg.private) {
      findings.push(`${label}: publishable package is marked private`);
    }
    if (pkg.version !== version) {
      findings.push(`${label}: version is '${pkg.version}', expected '${version}'`);
    }
    if (spec.scoped && pkg.publishConfig?.access !== 'public') {
      findings.push(`${label}: scoped package must set publishConfig.access to 'public'`);
    }
    if (spec.exactCoreDep && pkg.dependencies?.['nav-router'] !== version) {
      findings.push(
        `${label}: dependencies['nav-router'] is '${pkg.dependencies?.['nav-router']}', expected '${version}'`,
      );
    }
    if (spec.exactCorePeer && pkg.peerDependencies?.['nav-router'] !== version) {
      findings.push(
        `${label}: peerDependencies['nav-router'] is '${pkg.peerDependencies?.['nav-router']}', expected '${version}'`,
      );
    }
    if (spec.caretCorePeer && pkg.peerDependencies?.['nav-router'] !== `^${version}`) {
      findings.push(
        `${label}: peerDependencies['nav-router'] is '${pkg.peerDependencies?.['nav-router']}', expected '^${version}'`,
      );
    }
    for (const required of ['README.md', 'LICENSE']) {
      if (!existsSync(resolve(pkgDir, required))) {
        findings.push(`${spec.dir === '.' ? required : `${spec.dir}/${required}`}: missing file`);
      }
    }
  }

  for (const rel of discoverConsumers(dir)) {
    const pkg = readJson(resolve(dir, rel));
    for (const section of ['dependencies', 'devDependencies']) {
      for (const [dep, range] of Object.entries(pkg[section] ?? {})) {
        if (!packageNames.has(dep)) { continue; }
        if (range !== version && range !== `^${version}`) {
          findings.push(`${rel}: ${section}['${dep}'] is '${range}', expected '${version}' or '^${version}'`);
        }
      }
    }
  }

  const docsManifestPath = resolve(dir, 'docs/package.json');
  if (existsSync(docsManifestPath) && readJson(docsManifestPath).private !== true) {
    findings.push('docs/package.json: must remain private: true');
  }

  const lockPath = resolve(dir, 'package-lock.json');
  if (existsSync(lockPath)) {
    const lock = readJson(lockPath);
    if (lock.version !== version) {
      findings.push(`package-lock.json: top-level version is '${lock.version}', expected '${version}'`);
    }
    for (const spec of packages) {
      const key = spec.dir === '.' ? '' : spec.dir;
      const entry = lock.packages?.[key];
      if (entry && entry.version !== version) {
        findings.push(
          `package-lock.json: packages['${key || 'root'}'] version is '${entry.version}', expected '${version}'`,
        );
      }
    }
  }

  const changelogPath = resolve(dir, 'CHANGELOG.md');
  if (!existsSync(changelogPath)) {
    findings.push('CHANGELOG.md: missing file');
  }
  else if (parseSemver(version) && !CHANGELOG_HEADING_RE(version).test(readFileSync(changelogPath, 'utf8'))) {
    findings.push(`CHANGELOG.md: missing '## v${version}' entry (run \`npm run release:notes -- --write\`)`);
  }

  return { version, packages, findings };
}

export function bumpVersions(target, { dir = root, dryRun = false, syncLockfile = true } = {}) {
  const packages = discoverPackages(dir);
  const packageNames = new Set(packages.map((spec) => spec.name));
  const from = readJson(resolve(dir, 'package.json')).version;
  const to = nextVersion(from, target);
  const files = [];

  for (const spec of packages) {
    const manifestPath = resolve(dir, spec.dir, 'package.json');
    const rel = spec.dir === '.' ? 'package.json' : `${spec.dir}/package.json`;
    const pkg = readJson(manifestPath);
    pkg.version = to;
    if (spec.exactCoreDep && pkg.dependencies) {
      pkg.dependencies['nav-router'] = to;
    }
    if (spec.exactCorePeer && pkg.peerDependencies) {
      pkg.peerDependencies['nav-router'] = to;
    }
    if (spec.caretCorePeer && pkg.peerDependencies) {
      pkg.peerDependencies['nav-router'] = `^${to}`;
    }
    if (!dryRun) { writeJson(manifestPath, pkg); }
    files.push(rel);
  }

  for (const rel of discoverConsumers(dir)) {
    const manifestPath = resolve(dir, rel);
    const pkg = readJson(manifestPath);
    let touched = false;
    for (const section of ['dependencies', 'devDependencies']) {
      for (const [dep, range] of Object.entries(pkg[section] ?? {})) {
        if (!packageNames.has(dep)) { continue; }
        pkg[section][dep] = range.startsWith('^') ? `^${to}` : to;
        touched = true;
      }
    }
    if (touched) {
      if (!dryRun) { writeJson(manifestPath, pkg); }
      files.push(rel);
    }
  }

  if (syncLockfile && existsSync(resolve(dir, 'package-lock.json'))) {
    if (!dryRun) {
      execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts'], { cwd: dir, stdio: 'inherit' });
    }
    files.push('package-lock.json');
  }

  return { from, to, files };
}

const defaultExec = (cmd, args, cwd) => {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  return {
    status: result.status ?? 1,
    stdout: (result.stdout ?? '').trim(),
    stderr: (result.stderr ?? '').trim(),
  };
};

export function checkGitState({
  dir = root,
  version,
  allowDirty = false,
  allowBranch = false,
  allowLocalTag = false,
  checkRemote = true,
  exec = defaultExec,
} = {}) {
  const findings = [];
  const status = exec('git', ['status', '--porcelain'], dir);
  if (status.status !== 0) {
    findings.push(`git status failed: ${status.stderr}`);
    return { branch: null, sha: null, findings };
  }
  if (!allowDirty && status.stdout) {
    findings.push('working tree is dirty: commit or stash changes before publishing');
  }

  const branch = exec('git', ['rev-parse', '--abbrev-ref', 'HEAD'], dir).stdout || null;
  if (!allowBranch && branch !== 'main') {
    findings.push(`current branch is '${branch}', expected 'main' (pass --allow-branch to override)`);
  }

  const sha = exec('git', ['rev-parse', '--short', 'HEAD'], dir).stdout || null;

  if (checkRemote) {
    const headFull = exec('git', ['rev-parse', 'HEAD'], dir).stdout;
    const remoteMain = exec('git', ['ls-remote', '--heads', 'origin', 'refs/heads/main'], dir);
    if (remoteMain.status !== 0) {
      findings.push(`cannot read origin/main via git ls-remote: ${remoteMain.stderr || 'remote unreachable'}`);
    }
    else {
      const remoteSha = remoteMain.stdout.split(/\s+/)[0] || '';
      if (remoteSha && headFull && remoteSha !== headFull && branch === 'main') {
        findings.push(
          `local main (${headFull.slice(0, 7)}) differs from origin/main (${
            remoteSha.slice(0, 7)
          }): pull or push first`,
        );
      }
    }
  }

  if (version) {
    const tagName = `v${version}`;
    if (exec('git', ['tag', '-l', tagName], dir).stdout === tagName) {
      const headCommit = exec('git', ['rev-parse', 'HEAD'], dir).stdout;
      const tagCommit = exec('git', ['rev-parse', `${tagName}^{commit}`], dir).stdout;
      if (!allowLocalTag || !headCommit || tagCommit !== headCommit) {
        findings.push(`git tag '${tagName}' already exists locally`);
      }
    }
    if (checkRemote) {
      const remoteTag = exec('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tagName}`], dir);
      if (remoteTag.status !== 0) {
        findings.push(
          `cannot check remote tag '${tagName}' via git ls-remote: ${remoteTag.stderr || 'remote unreachable'}`,
        );
      }
      else if (remoteTag.stdout) {
        findings.push(`git tag '${tagName}' already exists on origin`);
      }
    }
  }

  return { branch, sha, findings };
}

export function checkRegistryState({
  dir = root,
  version,
  packages,
  tag = 'latest',
  resume = false,
  exec = defaultExec,
} = {}) {
  const findings = [];
  const parsed = parseSemver(version);
  if (parsed?.pre.length && tag === 'latest') {
    findings.push(
      `version ${version} is a prerelease: pass an explicit dist-tag like --tag next so it never overwrites 'latest'`,
    );
  }

  const whoami = exec('npm', ['whoami'], dir);
  const user = whoami.status === 0 ? whoami.stdout : null;
  if (!user) {
    findings.push('not logged in to npm (run `npm login` first)');
  }

  const plan = [];
  for (const spec of packages) {
    const info = exec('npm', ['view', spec.name, 'versions', 'dist-tags', '--json'], dir);
    let versions = [];
    let latest = null;
    if (info.status === 0 && info.stdout) {
      const parsedInfo = JSON.parse(info.stdout);
      const rawVersions = parsedInfo.versions;
      versions = Array.isArray(rawVersions) ? rawVersions : rawVersions ? [rawVersions] : [];
      latest = parsedInfo['dist-tags']?.latest ?? null;
    }
    else if (!/E404|404 Not Found/i.test(`${info.stderr}\n${info.stdout}`)) {
      findings.push(`npm view ${spec.name} failed: ${info.stderr || info.stdout}`);
    }

    const exists = versions.includes(version);
    if (
      !exists && parsed && !parsed.pre.length && tag === 'latest' && latest
      && parseSemver(latest) && compareSemver(version, latest) < 0
    ) {
      findings.push(
        `${spec.name}: ${version} is older than published latest (${latest}): pass an explicit --tag for maintenance releases`,
      );
    }

    plan.push({ ...spec, version, tag, status: exists ? 'skip' : 'publish' });
  }

  const alreadyPublished = plan.filter((entry) => entry.status === 'skip');
  if (alreadyPublished.length === plan.length) {
    if (!resume) {
      findings.push(
        `all ${plan.length} packages are already published on npm at ${version} (pass --resume to finish tagging and GitHub Release)`,
      );
    }
  }
  else if (alreadyPublished.length > 0 && !resume) {
    const names = alreadyPublished.map((entry) => entry.name).join(', ');
    findings.push(
      `already published at ${version}: ${names} (pass --resume to publish only the remaining packages)`,
    );
  }

  return { user, plan, findings };
}

export function generateNotes({
  dir = root,
  version,
  fromTag,
  date = new Date().toISOString().slice(0, 10),
  exec = defaultExec,
} = {}) {
  let baseTag = fromTag;
  if (!baseTag) {
    const desc = exec('git', ['describe', '--tags', '--match', 'v*', '--abbrev=0'], dir);
    if (desc.status === 0 && desc.stdout) {
      baseTag = desc.stdout;
    }
  }
  const range = baseTag ? `${baseTag}..HEAD` : 'HEAD';
  const log = exec('git', ['log', '--no-merges', range, '--format=%H\t%s'], dir);
  if (log.status !== 0) {
    throw new Error(`git log failed: ${log.stderr}`);
  }

  const sections = { 'Breaking Changes': [], Features: [], Performance: [], 'Bug Fixes': [] };

  for (const line of log.stdout ? log.stdout.split('\n') : []) {
    const tab = line.indexOf('\t');
    if (tab === -1) { continue; }
    const sha = line.slice(0, tab);
    const subject = line.slice(tab + 1);
    const filesRes = exec('git', ['diff-tree', '--no-commit-id', '--name-only', '-r', sha], dir);
    if (filesRes.status !== 0) { continue; }
    const shipped = (filesRes.stdout ? filesRes.stdout.split('\n') : []).filter((f) => SHIPPED_PATH_RE.test(f));
    if (!shipped.length) { continue; }

    const match = subject.match(/^([A-Za-z/]+)(?:\([^)]*\))?:\s+(.+?)(?:\s+\(#(\d+)\))?$/);
    if (!match) { continue; }
    const cats = match[1].split('/');
    const desc = match[2];
    const pr = match[3] ? ` ([#${match[3]}](${REPO_URL}/pull/${match[3]}))` : '';

    const scopes = new Set();
    if (shipped.some((f) => /^(src|types)\//.test(f))) { scopes.add('core'); }
    if (shipped.some((f) => f.startsWith('packages/plugins/'))) { scopes.add('plugins'); }
    for (const f of shipped) {
      const m = f.match(/^integrations\/([^/]+)\//);
      if (m) { scopes.add(m[1]); }
    }
    const list = [...scopes];
    const badge = list.length && !(list.length === 1 && list[0] === 'core') ? `**${list.join(', ')}:** ` : '';
    const entry = `- ${badge}${desc}${pr}`;

    if (cats.includes('BREAKING')) { sections['Breaking Changes'].push(entry); }
    else if (cats.includes('Feat')) { sections.Features.push(entry); }
    else if (cats.includes('Perf')) { sections.Performance.push(entry); }
    else if (cats.includes('Bug')) { sections['Bug Fixes'].push(entry); }
  }

  const body = Object.entries(sections)
    .filter(([, items]) => items.length > 0)
    .map(([heading, items]) => `### ${heading}\n\n${items.join('\n')}`)
    .join('\n\n');

  const markdown = body
    ? `## v${version} (${date})\n\n${body}\n`
    : `## v${version} (${date})\n\nMaintenance release.\n`;
  return { version, fromTag: baseTag ?? null, markdown };
}

export function prependChangelog(section, { dir = root, version, dryRun = false } = {}) {
  const path = resolve(dir, 'CHANGELOG.md');
  const existing = existsSync(path) ? readFileSync(path, 'utf8') : '# Changelog\n\n';
  if (version && CHANGELOG_HEADING_RE(version).test(existing)) {
    throw new Error(`CHANGELOG.md already contains an entry for v${version}`);
  }
  const cleanSection = `${section.trimEnd()}\n`;
  const firstRelease = existing.search(/^## v/m);
  const updated = firstRelease === -1
    ? `${existing.trimEnd()}\n\n${cleanSection}`
    : `${existing.slice(0, firstRelease)}${cleanSection}\n${existing.slice(firstRelease)}`;
  if (!dryRun) { writeFileSync(path, updated); }
  return updated;
}

export function extractChangelogSection(version, { dir = root } = {}) {
  const path = resolve(dir, 'CHANGELOG.md');
  if (!existsSync(path)) {
    throw new Error('CHANGELOG.md does not exist');
  }
  const content = readFileSync(path, 'utf8');
  const match = CHANGELOG_HEADING_RE(version).exec(content);
  if (!match) {
    throw new Error(`CHANGELOG.md has no '## v${version}' section`);
  }
  const start = match.index;
  const rest = content.slice(start + match[0].length);
  const next = rest.search(/\n## v/);
  const slice = next === -1 ? content.slice(start) : content.slice(start, start + match[0].length + next);
  return `${slice.trim()}\n`;
}

// strict per-command CLI parsing via node:util so typos or missing option values fail before any side effect
export function parseArgs(argv) {
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') {
    return { command: 'help', rest: [], flags: { help: true } };
  }
  const [command, ...restArgs] = argv;
  const options = COMMAND_OPTIONS[command];
  if (!options) {
    throw new Error(`unknown command '${command}'`);
  }
  const { values, positionals } = nodeParseArgs({
    args: restArgs,
    options,
    strict: true,
    allowPositionals: command === 'bump',
  });
  for (const key of ['tag', 'otp', 'from']) {
    if (key in values && !values[key].trim()) {
      throw new Error(`--${key} requires a non-empty value`);
    }
  }
  return { command, rest: positionals, flags: values };
}

const printFindings = (label, findings) => {
  console.error(`${label} failed (${findings.length}):`);
  for (const item of findings) {
    console.error(`  - ${item}`);
  }
};

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  }
  finally {
    rl.close();
  }
}

async function runPublish(flags) {
  // dry run is the safe default; real publish requires explicitly spelling --publish (and never with --dry-run)
  if (flags.publish && flags['dry-run']) {
    console.error('cannot pass both --publish and --dry-run');
    process.exitCode = 1;
    return;
  }
  const dryRun = !flags.publish;
  const resume = Boolean(flags.resume);
  const skipChecks = Boolean(flags['skip-checks']);
  const allowDirty = Boolean(flags['allow-dirty']);
  const allowBranch = Boolean(flags['allow-branch']);
  const offline = Boolean(flags.offline);
  const noRelease = Boolean(flags['no-release']);
  const yes = Boolean(flags.yes);
  const tag = flags.tag ?? 'latest';
  let otp = flags.otp ?? '';

  if (offline && !dryRun) {
    console.error('--offline cannot be used with --publish');
    process.exitCode = 1;
    return;
  }
  if (otp && !/^\d{6}$/.test(otp)) {
    console.error(`--otp must be a 6-digit code, got '${otp}'`);
    process.exitCode = 1;
    return;
  }

  const lockstep = checkLockstep(root);
  const { version, packages } = lockstep;
  const git = checkGitState({
    dir: root,
    version,
    allowDirty,
    allowBranch,
    allowLocalTag: resume,
    checkRemote: !offline,
  });
  const findings = [...lockstep.findings, ...git.findings];

  let user = '(offline dry-run)';
  let plan = packages.map((spec) => ({ ...spec, version, tag, status: 'publish' }));

  if (!offline) {
    const registry = checkRegistryState({ dir: root, version, packages, tag, resume });
    user = registry.user;
    plan = registry.plan;
    findings.push(...registry.findings);
    if (!noRelease && defaultExec('gh', ['auth', 'status'], root).status !== 0) {
      findings.push(
        'not logged in to GitHub CLI (run `gh auth login`, or pass --no-release to skip tagging and GitHub Release)',
      );
    }
  }

  let releaseNotes = '';
  if (!noRelease && !findings.some((f) => f.startsWith('CHANGELOG.md:'))) {
    releaseNotes = extractChangelogSection(version, { dir: root });
  }

  if (findings.length) {
    printFindings('release preflight', findings);
    process.exitCode = 1;
    return;
  }

  if (!skipChecks) {
    const { scripts = {} } = readJson(resolve(root, 'package.json'));
    const verifyScripts = ['decisions:check', 'size:check', 'types', 'test'].filter((name) => name in scripts);
    console.log(`Running release verification (${verifyScripts.join(', ')})...`);
    for (const script of verifyScripts) {
      const res = spawnSync('npm', ['run', script], { cwd: root, stdio: 'inherit' });
      if (res.status !== 0) {
        console.error(`verification failed at \`npm run ${script}\``);
        process.exitCode = res.status ?? 1;
        return;
      }
    }
  }

  const isPrerelease = Boolean(parseSemver(version)?.pre.length);
  console.log(`\nPublish plan${dryRun ? ' (DRY RUN — pass --publish to actually publish)' : ''}:`);
  console.log(`  version: ${version}`);
  console.log(`  tag:     ${tag}`);
  console.log(`  git:     ${git.branch} @ ${git.sha}`);
  console.log(`  npm:     ${user}`);
  for (const item of plan) {
    const action = item.status === 'skip' ? 'skip (already on npm)' : 'publish';
    console.log(`  - ${item.name.padEnd(24)} ${item.version}  [${action}]`);
  }
  if (!noRelease) {
    console.log(`  - git tag + push         v${version} (note: v* tags trigger live docs deploy)`);
    console.log(`  - GitHub Release         v${version}${isPrerelease ? ' (prerelease)' : ''} from CHANGELOG.md`);
  }
  console.log('');

  if (!dryRun && !yes) {
    if (!process.stdin.isTTY) {
      console.error('refusing non-interactive publish without --yes');
      process.exitCode = 1;
      return;
    }
    const confirmation = await ask(
      `Type "${version}" to publish to npm${noRelease ? '' : ' and create GitHub Release'}: `,
    );
    if (confirmation !== version) {
      console.error(`aborted: expected '${version}', received '${confirmation}'`);
      process.exitCode = 1;
      return;
    }
    if (!otp) {
      const entered = await ask('2FA OTP code (leave blank for browser/passkey or token auth): ');
      if (entered) {
        if (!/^\d{6}$/.test(entered)) {
          console.error(`aborted: OTP must be 6 digits, got '${entered}'`);
          process.exitCode = 1;
          return;
        }
        otp = entered;
      }
    }
  }

  const toPublish = plan.filter((item) => item.status === 'publish');
  for (let i = 0; i < toPublish.length; i++) {
    const item = toPublish[i];
    const publishArgs = ['publish', '--tag', tag];
    if (dryRun) { publishArgs.push('--dry-run'); }
    if (otp) { publishArgs.push(`--otp=${otp}`); }
    console.log(
      `\n[${i + 1}/${toPublish.length}] ${
        dryRun ? 'Dry-run publishing' : 'Publishing'
      } ${item.name}@${item.version}...`,
    );
    const res = spawnSync('npm', publishArgs, { cwd: resolve(root, item.dir), stdio: 'inherit' });
    if (res.status !== 0) {
      const remaining = toPublish.slice(i).map((entry) => entry.name).join(', ');
      console.error(`\npublish failed on ${item.name}@${item.version}.`);
      if (i > 0) {
        console.error(`Remaining packages: ${remaining}`);
        console.error('Re-run with: npm run release:publish -- --publish --resume');
      }
      process.exitCode = res.status ?? 1;
      return;
    }
  }

  if (dryRun) {
    if (!noRelease && releaseNotes) {
      console.log(`\n[dry-run] Would tag v${version}, push to origin, and create GitHub Release with notes:\n`);
      process.stdout.write(releaseNotes);
    }
    console.log(`\nDry run passed for all ${toPublish.length} packages at ${version}.`);
    return;
  }

  if (toPublish.length > 0) {
    console.log(`\nPublished all ${toPublish.length} packages at ${version}.`);
  }
  else {
    console.log(`\nAll ${plan.length} packages are already published on npm at ${version}; continuing to release.`);
  }
  if (noRelease) { return; }

  const tagName = `v${version}`;
  const hasLocalTag = defaultExec('git', ['rev-parse', '--verify', `refs/tags/${tagName}`], root).status === 0;
  console.log(`\n${hasLocalTag ? 'Pushing existing tag' : 'Tagging and pushing'} ${tagName}...`);
  const gitSteps = hasLocalTag
    ? [['push', 'origin', tagName]]
    : [['tag', '-a', tagName, '-m', tagName], ['push', 'origin', tagName]];
  for (const args of gitSteps) {
    const res = spawnSync('git', args, { cwd: root, stdio: 'inherit' });
    if (res.status !== 0) {
      console.error(`git ${args.join(' ')} failed after npm publish. Re-run with:`);
      console.error('  npm run release:publish -- --publish --resume');
      console.error(`Or finish manually: git tag -a ${tagName} -m ${tagName} && git push origin ${tagName}`);
      process.exitCode = res.status ?? 1;
      return;
    }
  }

  console.log(`Creating GitHub Release ${tagName} from CHANGELOG.md...`);
  const ghArgs = ['release', 'create', tagName, '--title', tagName, '--notes-file', '-'];
  if (isPrerelease) { ghArgs.push('--prerelease'); }
  const ghRes = spawnSync('gh', ghArgs, { cwd: root, input: releaseNotes, stdio: ['pipe', 'inherit', 'inherit'] });
  if (ghRes.status !== 0) {
    console.error(`gh release create failed. Tag ${tagName} was pushed; re-run manually with:`);
    console.error(
      `  npm run release:notes -- --extract | gh release create ${tagName} --title "${tagName}" --notes-file -`,
    );
    process.exitCode = ghRes.status ?? 1;
    return;
  }
  console.log(`\nReleased ${tagName} (npm + git tag + GitHub Release).`);
}

async function main() {
  const { command, rest, flags } = parseArgs(process.argv.slice(2));

  if (command === 'help' || flags.help) {
    console.log(USAGE);
    return;
  }

  if (command === 'check') {
    const lockstep = checkLockstep(root);
    const findings = [...lockstep.findings];
    if (flags.strict) {
      const git = checkGitState({
        dir: root,
        version: lockstep.version,
        allowDirty: Boolean(flags['allow-dirty']),
        allowBranch: Boolean(flags['allow-branch']),
        checkRemote: !flags.offline,
      });
      findings.push(...git.findings);
    }
    if (findings.length) {
      printFindings('release check', findings);
      process.exitCode = 1;
      return;
    }
    console.log(`release check ok (${lockstep.packages.length} packages locked at ${lockstep.version})`);
    return;
  }

  if (command === 'notes') {
    const { version } = readJson(resolve(root, 'package.json'));
    if (flags.extract) {
      process.stdout.write(extractChangelogSection(version, { dir: root }));
      return;
    }
    const { fromTag, markdown } = generateNotes({
      dir: root,
      version,
      fromTag: flags.from,
    });
    if (flags.write) {
      prependChangelog(markdown, { dir: root, version, dryRun: Boolean(flags['dry-run']) });
      console.log(
        `${flags['dry-run'] ? '[dry-run] Would prepend' : 'Prepended'} v${version} notes${
          fromTag ? ` (since ${fromTag})` : ''
        } into CHANGELOG.md`,
      );
      return;
    }
    process.stdout.write(markdown);
    return;
  }

  if (command === 'bump') {
    const [target] = rest;
    if (!target || rest.length > 1) {
      console.error('usage: node tools/release.js bump <patch|minor|major|x.y.z> [--dry-run] [--no-notes]');
      process.exitCode = 1;
      return;
    }
    const dryRun = Boolean(flags['dry-run']);
    const result = bumpVersions(target, { dir: root, dryRun });
    console.log(`${dryRun ? '[dry-run] Would bump' : 'Bumped'} ${result.from} -> ${result.to}:`);
    for (const file of result.files) {
      console.log(`  - ${file}`);
    }
    if (!flags['no-notes']) {
      const { fromTag, markdown } = generateNotes({ dir: root, version: result.to });
      prependChangelog(markdown, { dir: root, version: result.to, dryRun });
      console.log(
        `${dryRun ? '[dry-run] Would prepend' : 'Prepended'} v${result.to} notes${
          fromTag ? ` (since ${fromTag})` : ' (initial release from HEAD)'
        } into CHANGELOG.md`,
      );
    }
    if (!dryRun) {
      const verified = checkLockstep(root);
      if (verified.findings.length) {
        printFindings('post-bump check', verified.findings);
        process.exitCode = 1;
        return;
      }
      console.log('Next step: review CHANGELOG.md, merge to main, then run `npm run release:publish -- --publish`.');
    }
    return;
  }

  if (command === 'publish') {
    await runPublish(flags);
    return;
  }

  console.error(USAGE);
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
