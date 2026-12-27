#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRegistry, registryLockFile, withRegistryLock, writeRegistry } from './lib/registry-io.mjs';
import {
  appPath,
  closedReservations,
  consumedNumbers,
  describeRange,
  dropReservations,
  firstFreeRange,
  isOpenStatus,
  migrationPrefixOf,
  nextMigrationPrefix,
  openReservations,
  reservationFor,
  reservedNumbers,
  sameApp,
  upsertReservation,
  usedNumbers,
  widenRange,
} from './lib/reservations.mjs';
import { localDate, resolveSpecRef } from './lib/task-registry.mjs';

const SDD = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const REPO = resolve(SDD, '..');
const RESERVATIONS_FILE = join(SDD, 'reservations.json');
const SKIPPED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nx', 'docs']);
const MIGRATION_DIR_NAMES = new Set(['migrations', 'migration']);
const STANDALONE_ROOTS = ['prisma', 'db', 'src'];
const MAX_DEPTH = 6;
const REGISTRY_OF_KIND = { ep: 'api', comp: 'components' };
const KIND_LABEL = { ep: 'endpoint', comp: 'component' };
const VALUE_FLAGS = ['app', 'ep', 'comp'];
const BOOLEAN_FLAGS = ['json', 'migration', 'help'];

const USAGE = `Usage: pnpm sdd:reserve <spec-id|slug> [--app <app-key>] [--ep N] [--comp N] [--migration] [--json]
       pnpm sdd:reserve release <spec-id|slug> [--app <app-key>] [--json]
       pnpm sdd:reserve prune [--json]
       pnpm sdd:reserve list [--json]

  Reserves N consecutive endpoint ids (--ep), N component ids (--comp) and/or the next migration
  prefix (--migration) for a spec, so specs worked in parallel never pick the same ones.
  Ids are correlative per app-key: --app defaults to the app of the spec in sdd/specs/index.json.
  A bare key means apps/<key>; libs/<key> is another app.
  A free range is the first run of N ids (gaps included) that is not in api.json / components.json,
  not referenced by a "consumes" list nor reserved by another open spec, in this worktree and in every
  other worktree of the repo. Ids use 3 digits up to 999 and 4 digits up to 9999.
  A spec that already holds ids of a kind for the app gets its range widened by N (right after it,
  or right before it); if those ids are taken nothing is written and it exits 1.
  The migration prefix follows the migration folders of the app only (Flyway V<n>__ included).
  release  → drops the reservations of a spec (all its apps, or only --app).
  prune    → drops reservations of completed / cancelled specs and of specs missing from specs/index.json.
  list     → prints the reservations of this worktree and the open ones of the others.
  The file sdd/reservations.json is created on the first reservation (policy "warn").
  --json   → structured output for agents

Exits 0 ok, 1 nothing granted, nothing free or a nonexistent spec state, 2 on a usage error or an
unreadable registry (nothing is written).`;

function usageError(message) {
  process.stderr.write(`[sdd:reserve] ✗ ${message}\n`);
  process.exit(2);
}

function failWith(message) {
  process.stderr.write(`[sdd:reserve] ✗ ${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === '-h') flags.help = true;
    else if (!token.startsWith('--')) positional.push(token);
    else {
      const [name, inline] = token.slice(2).split(/=(.*)/s);
      if (BOOLEAN_FLAGS.includes(name)) flags[name] = true;
      else if (VALUE_FLAGS.includes(name)) {
        const value = inline ?? argv[++index];
        if (value === undefined) usageError(`--${name} needs a value`);
        flags[name] = value;
      } else usageError(`unknown option --${name}`);
    }
  }
  return { flags, positional };
}

const { flags: FLAGS, positional: POSITIONAL } = parseArgs(process.argv.slice(2));
const json = Boolean(FLAGS.json);

function countOf(flags, name) {
  if (flags[name] === undefined) return null;
  if (!/^\d+$/.test(flags[name]) || Number(flags[name]) < 1) usageError(`--${name} must be a positive integer`);
  return Number(flags[name]);
}

function readOwn(path, fallback) {
  const read = readRegistry(path, fallback);
  if (read.error) usageError(`${relative(REPO, path).split('\\').join('/')}: ${read.error}. Fix the file (merge conflict markers?); nothing was written`);
  return read;
}

function readForeign(path, fallback) {
  const read = readRegistry(path, fallback);
  return read.error ? { doc: fallback(), format: null } : read;
}

const defaultFile = () => ({ $schema: './schemas/reservations.schema.json', policy: 'warn', reservations: [] });

function readState(root, strict) {
  const sdd = join(root, 'sdd');
  const read = strict ? readOwn : readForeign;
  const specs = read(join(sdd, 'specs', 'index.json'), () => null).doc?.specs ?? [];
  const reservations = read(join(sdd, 'reservations.json'), defaultFile);
  const file = reservations.doc ?? defaultFile();
  if (strict && !Array.isArray(file.reservations)) usageError('sdd/reservations.json has no "reservations" array; nothing was written');
  return {
    root,
    specs,
    statusBySpec: new Map(specs.map((spec) => [spec.id, spec.status])),
    file,
    format: reservations.format,
    reservations: Array.isArray(file.reservations) ? file.reservations : [],
    migrationsDirs: Array.isArray(file.migrations_dirs) ? file.migrations_dirs : [],
    api: read(join(sdd, 'api.json'), () => null).doc,
    components: read(join(sdd, 'components.json'), () => null).doc,
  };
}

function git(args) {
  const run = spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8' });
  return run.status === 0 ? run.stdout : null;
}

const realOrSelf = (path) => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};

function kitOffset() {
  const top = git(['rev-parse', '--show-toplevel'])?.trim();
  return top ? relative(realOrSelf(top), realOrSelf(REPO)) : '';
}

function otherWorktreeRoots() {
  const listing = git(['worktree', 'list', '--porcelain']);
  if (listing === null) return [];
  const self = realOrSelf(REPO);
  const offset = kitOffset();
  return listing
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => join(line.slice('worktree '.length).trim(), offset))
    .filter((root) => existsSync(join(root, 'sdd')) && realOrSelf(root) !== self);
}

function subdirsOf(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !SKIPPED_DIRS.has(entry.name));
  } catch {
    return [];
  }
}

function migrationDirsUnder(dir, depth = 1) {
  if (depth > MAX_DEPTH || !existsSync(dir)) return [];
  return subdirsOf(dir).flatMap((entry) =>
    MIGRATION_DIR_NAMES.has(entry.name) ? [join(dir, entry.name)] : migrationDirsUnder(join(dir, entry.name), depth + 1),
  );
}

const posixDir = (dir) => String(dir).split('\\').join('/').replace(/^\.\//, '').replace(/\/+$/, '');

function extraDirs(root, extra, insideOf) {
  return extra
    .map(posixDir)
    .filter((dir) => insideOf === null || dir === insideOf || dir.startsWith(`${insideOf}/`))
    .map((dir) => join(root, dir))
    .filter(existsSync);
}

function migrationFolders(root, app, extra) {
  const appDir = join(root, appPath(app));
  if (existsSync(appDir)) return [...migrationDirsUnder(appDir), ...extraDirs(root, extra, appPath(app))];
  const rootMigrations = existsSync(join(root, 'migrations')) ? [join(root, 'migrations')] : [];
  return [...STANDALONE_ROOTS.flatMap((name) => migrationDirsUnder(join(root, name))), ...rootMigrations, ...extraDirs(root, extra, null)];
}

function entriesOf(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

function migrationPrefixesIn(root, app, extra) {
  return [...new Set(migrationFolders(root, app, extra))].flatMap(entriesOf).map(migrationPrefixOf).filter(Boolean);
}

function currentState() {
  const state = readState(REPO, true);
  if (!state.specs.length) usageError('sdd/specs/index.json is missing or has no specs');
  return state;
}

function worldOf(state) {
  const everyone = [state, ...otherWorktreeRoots().map((root) => readState(root, false))];
  const consumed = (kind) => consumedNumbers(everyone.flatMap((one) => [one.api, one.components]), kind);
  return {
    openReservations: everyone.flatMap((one) => openReservations(one.reservations, one.statusBySpec)),
    used: (kind, app, exceptSpec = null) =>
      new Set([...everyone.flatMap((one) => [...usedNumbers(one[REGISTRY_OF_KIND[kind]], kind, app, exceptSpec)]), ...consumed(kind)]),
    migrationPrefixes: (app) => everyone.flatMap((one) => migrationPrefixesIn(one.root, app, one.migrationsDirs)),
  };
}

function save(state, reservations) {
  writeRegistry(RESERVATIONS_FILE, { ...state.file, reservations }, state.format);
}

function freshRange(kind, count, app, world, owner) {
  const taken = new Set([...world.used(kind, app), ...reservedNumbers(world.openReservations, kind, app)]);
  const range = firstFreeRange(taken, count);
  if (!range) failWith(`no free run of ${count} ${KIND_LABEL[kind]} id(s) is left for ${owner} (limit 9999)`);
  return { range, added: range };
}

function widenedRange(kind, count, app, world, owner, held) {
  const others = world.openReservations.filter((reservation) => reservation.spec !== owner);
  const taken = new Set([...world.used(kind, app, owner), ...reservedNumbers(others, kind, app)]);
  const widened = widenRange(held, count, taken);
  if (!widened) {
    failWith(`${owner} holds ${describeRange(kind, held)} and the ${count} ${KIND_LABEL[kind]} id(s) right after or before it are taken: nothing was written. Release it and reserve the full count again`);
  }
  return widened;
}

function nextMigration(app, world) {
  const reserved = world.openReservations.filter((reservation) => sameApp(reservation.app, app) && reservation.migration).map((reservation) => reservation.migration);
  return nextMigrationPrefix(world.migrationPrefixes(app), reserved);
}

function grantsFor(requested, { owner, app, held, world }) {
  const holds = {};
  const added = {};
  const already = {};
  for (const kind of ['ep', 'comp']) {
    if (requested[kind] === null) continue;
    const grant = held?.[kind] ? widenedRange(kind, requested[kind], app, world, owner, held[kind]) : freshRange(kind, requested[kind], app, world, owner);
    holds[kind] = grant.range;
    added[kind] = grant.added;
  }
  if (requested.migration && held?.migration) already.migration = held.migration;
  else if (requested.migration) holds.migration = added.migration = nextMigration(app, world);
  return { holds, added, already };
}

function reserveLocked(query, requested, appFlag) {
  const state = currentState();
  const resolved = resolveSpecRef(state.specs, query);
  if (resolved.error) usageError(resolved.error);
  const spec = resolved.spec;
  if (!isOpenStatus(spec.status)) failWith(`${spec.id} is ${spec.status}: nothing to reserve`);
  const app = appFlag ?? spec.app;
  if (!/^((apps|libs|tools)\/)?[a-z][a-z0-9-]*$/.test(String(app))) usageError(`invalid app-key "${app}"`);
  const held = reservationFor(state.reservations, spec.id, app);
  const grants = grantsFor(requested, { owner: spec.id, app, held, world: worldOf(state) });
  const granted = Object.keys(grants.added).length > 0;
  if (granted) save(state, upsertReservation(state.reservations, spec.id, app, localDate(new Date()), grants.holds));
  report(spec.id, app, grants, granted);
  if (!granted) process.exit(1);
}

function describeParts(parts) {
  return [
    parts.ep && describeRange('ep', parts.ep),
    parts.comp && describeRange('comp', parts.comp),
    parts.migration && `migration ${parts.migration}`,
  ].filter(Boolean);
}

function report(spec, app, { holds, added, already }, granted) {
  if (json) {
    console.log(JSON.stringify({ ok: granted, spec, app, reserved: added, holds, already }, null, 2));
    return;
  }
  if (granted) console.log(`Reserved for ${spec} (${app}): ${describeParts(added).join(' · ')} — holds ${describeParts(holds).join(' · ')}`);
  if (Object.keys(already).length) console.log(`Already reserved for ${spec} (${app}): ${describeParts(already).join(' · ')}${granted ? '' : ' — nothing new was granted'}`);
}

function releaseLocked(query, appFlag) {
  const state = currentState();
  const resolved = resolveSpecRef(state.specs, query);
  if (resolved.error) usageError(resolved.error);
  const matches = (reservation) => reservation.spec === resolved.spec.id && (!appFlag || sameApp(reservation.app, appFlag));
  const dropped = state.reservations.filter(matches);
  if (dropped.length) save(state, dropReservations(state.reservations, matches));
  summarize('released', `${resolved.spec.id} holds no reservation to release`, dropped);
}

function pruneLocked() {
  const state = currentState();
  const dead = closedReservations(state.reservations, state.statusBySpec);
  if (dead.length) save(state, dropReservations(state.reservations, (reservation) => dead.includes(reservation)));
  summarize('pruned', 'nothing to prune', dead);
}

function summarize(done, nothing, dropped) {
  if (json) console.log(JSON.stringify({ ok: true, [done]: dropped }, null, 2));
  else console.log(dropped.length ? `${done} ${dropped.length} reservation(s): ${dropped.map((r) => `${r.spec} (${r.app})`).join(', ')}` : nothing);
}

function list() {
  const state = currentState();
  const rows = [
    ...state.reservations.map((reservation) => ({ ...reservation, worktree: state.root, status: state.statusBySpec.get(reservation.spec) ?? 'unknown' })),
    ...otherWorktreeRoots()
      .map((root) => readState(root, false))
      .flatMap((one) => openReservations(one.reservations, one.statusBySpec).map((reservation) => ({ ...reservation, worktree: one.root, status: one.statusBySpec.get(reservation.spec) }))),
  ];
  if (json) {
    console.log(JSON.stringify({ ok: true, reservations: rows }, null, 2));
    return;
  }
  if (!rows.length) console.log('No reservations.');
  for (const row of rows) console.log(`${row.spec} (${row.app}) [${row.status}] ${describeParts(row).join(' · ')}${row.worktree === state.root ? '' : ` · worktree ${row.worktree}`}`);
}

const locked = (work) => withRegistryLock(registryLockFile(REPO, 'reservations', RESERVATIONS_FILE), work);

function requestedOf(flags) {
  const requested = { ep: countOf(flags, 'ep'), comp: countOf(flags, 'comp'), migration: Boolean(flags.migration) };
  if (requested.ep === null && requested.comp === null && !requested.migration) usageError(`nothing to reserve: pass --ep N, --comp N and/or --migration\n${USAGE}`);
  return requested;
}

async function main(positional, flags) {
  const [command] = positional;
  if (command === 'prune') return locked(pruneLocked);
  if (command === 'list') return list();
  if (command === 'release') {
    if (positional.length < 2) usageError(`release needs a spec\n${USAGE}`);
    return locked(() => releaseLocked(positional[1], flags.app));
  }
  if (positional.length !== 1) usageError(USAGE);
  const requested = requestedOf(flags);
  return locked(() => reserveLocked(positional[0], requested, flags.app));
}

if (FLAGS.help) {
  console.log(USAGE);
  process.exit(0);
}
main(POSITIONAL, FLAGS).catch((error) => failWith(error.message));
