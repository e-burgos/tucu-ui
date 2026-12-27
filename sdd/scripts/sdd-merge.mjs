#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeConstitution, mergeJson, renderJsonWithConflicts } from './lib/registry-merge.mjs';

const SCRIPT = fileURLToPath(import.meta.url);
const SDD = resolve(SCRIPT, '..', '..');
const REPO = resolve(SDD, '..');

const USAGE = `Usage: node sdd/scripts/sdd-merge.mjs [install] [--quiet]
       node sdd/scripts/sdd-merge.mjs status [--json]
       node sdd/scripts/sdd-merge.mjs driver json|constitution|generated <O> <A> <B> [<P>]

  Merges the registries under sdd/ by identity (id, module, spec, name, path) instead of by line, so
  specs worked in parallel stop conflicting on api.json, global.json, specs/index.json, fixes.json,
  reservations.json, schema.json, components.json and the tables of context/constitution.md.
  install   writes merge.sdd-json, merge.sdd-constitution and merge.sdd-generated to the local
            .git/config (idempotent; outside a git repository it does nothing). sdd/.gitattributes
            already points each registry at its driver. Without the drivers, git merges as text.
  driver    is what git runs (%O %A %B %P): writes the merge to <A>, exits 0 clean or 1 with
            conflict markers; the same field changed differently on both sides is a conflict.
            tasks.json and catalog.json are generated: ours is kept, then run
            pnpm sdd:rebuild-tasks-index && pnpm sdd:rebuild-catalog
            Without node in the PATH git runs, the driver falls back to git merge-file (real markers).
  status    shows whether each driver is registered with the current command, its script exists,
            node resolves and sdd/.gitattributes has its lines; ok is true only when all hold.

Exits 0 ok, 1 conflict, 2 usage error or a text merge git merge-file could not do (file left as ours).`;

const DRIVERS = {
  json: { name: 'sdd-json', label: 'SDD registries merged by identity' },
  constitution: { name: 'sdd-constitution', label: 'SDD constitution tables merged by row' },
  generated: { name: 'sdd-generated', label: 'SDD generated registries (rebuild after merge)' },
};

const JSON_REGISTRIES = [
  '/global.json',
  '/api.json',
  '/components.json',
  '/schema.json',
  '/fixes.json',
  '/reservations.json',
  '/specs/index.json',
];
const GENERATED_REGISTRIES = ['/tasks.json', '/catalog.json'];
const CONSTITUTION = '/context/constitution.md';

const ATTRIBUTE_LINES = [
  ...JSON_REGISTRIES.map((path) => `${path} merge=${DRIVERS.json.name}`),
  ...GENERATED_REGISTRIES.map((path) => `${path} merge=${DRIVERS.generated.name}`),
  `${CONSTITUTION} merge=${DRIVERS.constitution.name}`,
];

function usageError(message) {
  process.stderr.write(`[sdd-merge] ✗ ${message}\n${USAGE}\n`);
  process.exit(2);
}

function readText(file) {
  return readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
}

function parseJson(text) {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return null;
  }
}

const TEXT_MERGE_LABELS = ['-L', 'ours', '-L', 'base', '-L', 'theirs'];
const FIRST_ERROR_STATUS = 128;
const TEXT_MERGE_ERROR_EXIT = 2;

function isTextMergeError(status) {
  return status === null || status < 0 || status >= FIRST_ERROR_STATUS;
}

function mergeAsText(ancestor, current, other) {
  const result = spawnSync('git', ['merge-file', ...TEXT_MERGE_LABELS, current, ancestor, other], {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (isTextMergeError(result.status)) {
    process.stderr.write(`[sdd-merge] ✗ git merge-file failed (${result.status ?? result.error?.message}): ${current} left as ours, resolve it by hand\n`);
    return TEXT_MERGE_ERROR_EXIT;
  }
  return result.status === 0 ? 0 : 1;
}

function reportConflicts(label, conflicts) {
  for (const conflict of conflicts) {
    process.stderr.write(`[sdd-merge] conflict in ${label}: ${conflict.path}\n`);
  }
}

function driverJson(ancestor, current, other, label) {
  const baseText = readText(ancestor);
  const base = baseText.trim() === '' ? { value: undefined } : parseJson(baseText);
  const ours = parseJson(readText(current));
  const theirs = parseJson(readText(other));
  if (!base || !ours || !theirs) return mergeAsText(ancestor, current, other);
  const { doc, conflicts } = mergeJson(base.value, ours.value, theirs.value);
  if (doc === undefined) return mergeAsText(ancestor, current, other);
  writeFileSync(current, renderJsonWithConflicts(doc, conflicts));
  reportConflicts(label, conflicts);
  return conflicts.length === 0 ? 0 : 1;
}

function driverConstitution(ancestor, current, other, label) {
  const { text, conflicts, fallback } = mergeConstitution(readText(ancestor), readText(current), readText(other));
  if (fallback) return mergeAsText(ancestor, current, other);
  writeFileSync(current, text);
  reportConflicts(label, conflicts);
  return conflicts.length === 0 ? 0 : 1;
}

function driverGenerated(label) {
  process.stderr.write(
    `[sdd-merge] ${label} is generated: kept ours. Regenerate it: pnpm sdd:rebuild-tasks-index && pnpm sdd:rebuild-catalog\n`,
  );
  return 0;
}

function runDriver(kind, files) {
  if (!DRIVERS[kind] || files.length < 3) usageError('driver needs <json|constitution|generated> <O> <A> <B> [<P>]');
  const [ancestor, current, other, pathname] = files;
  const label = pathname ?? current;
  if (kind === 'generated') return driverGenerated(label);
  return kind === 'json'
    ? driverJson(ancestor, current, other, label)
    : driverConstitution(ancestor, current, other, label);
}

function git(args, cwd) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

function repositoryRoot() {
  return git(['rev-parse', '--show-toplevel'], REPO);
}

function shellQuote(text) {
  return `'${text.replaceAll("'", `'\\''`)}'`;
}

function scriptPath(root) {
  return relative(root, realpathSync(SCRIPT)).split('\\').join('/');
}

function driverCommand(root, kind) {
  const textFallback = `git merge-file ${TEXT_MERGE_LABELS.join(' ')} %A %O %B`;
  const launch = `node ${shellQuote(scriptPath(root))} driver ${kind} %O %A %B %P`;
  return `${launch} || { code=$?; [ $code -eq 127 ] || exit $code; ${textFallback}; }`;
}

function configuredScript(command) {
  const match = /^node\s+(?:'((?:[^']|'\\'')*)'|(\S+))/.exec(command ?? '');
  if (!match) return null;
  return match[1] !== undefined ? match[1].replaceAll(`'\\''`, "'") : match[2];
}

function nodeResolves() {
  return !spawnSync('node', ['--version'], { stdio: 'ignore' }).error;
}

function driverState(root, kind, name) {
  const command = git(['config', '--local', '--get', `merge.${name}.driver`], root);
  if (!command) return 'missing';
  const script = configuredScript(command);
  if (!script || !existsSync(resolve(root, script))) return 'script missing';
  return command === driverCommand(root, kind) ? 'ok' : 'outdated';
}

function configure(root, key, value) {
  if (git(['config', '--local', '--get', key], root) === value) return;
  git(['config', '--local', key, value], root);
}

function runInstall(quiet) {
  const root = repositoryRoot();
  if (!root) {
    if (!quiet) console.log('[sdd-merge] not a git repository: nothing to register');
    return 0;
  }
  for (const [kind, { name, label }] of Object.entries(DRIVERS)) {
    configure(root, `merge.${name}.name`, label);
    configure(root, `merge.${name}.driver`, driverCommand(root, kind));
    if (!quiet) console.log(`[sdd-merge] registered merge.${name}`);
  }
  return 0;
}

function attributeLinesPresent() {
  const file = join(SDD, '.gitattributes');
  const present = existsSync(file) ? readText(file).split('\n').map((line) => line.trim()) : [];
  return ATTRIBUTE_LINES.every((line) => present.includes(line));
}

function driverStates(root) {
  return Object.fromEntries(
    Object.entries(DRIVERS).map(([kind, { name }]) => [name, root ? driverState(root, kind, name) : 'missing']),
  );
}

function runStatus(asJson) {
  const root = repositoryRoot();
  const states = driverStates(root);
  const drivers = Object.fromEntries(Object.entries(states).map(([name, state]) => [name, state === 'ok']));
  const attributes = attributeLinesPresent();
  const node = nodeResolves();
  const ok = Boolean(root) && attributes && node && Object.values(drivers).every(Boolean);
  const status = { repository: Boolean(root), drivers, states, attributes, node, ok };
  if (asJson) {
    console.log(JSON.stringify(status, null, 2));
    return 0;
  }
  console.log(`[sdd-merge] git repository : ${status.repository ? 'yes' : 'no'}`);
  for (const [name, state] of Object.entries(states)) {
    console.log(`[sdd-merge] merge.${name.padEnd(16)}: ${state === 'ok' ? 'registered' : state}`);
  }
  console.log(`[sdd-merge] sdd/.gitattributes: ${attributes ? 'ok' : 'missing lines'}`);
  console.log(`[sdd-merge] node in PATH     : ${node ? 'yes' : 'no (drivers fall back to the text merge)'}`);
  if (Object.values(drivers).includes(false) && root) console.log('[sdd-merge] run: pnpm sdd:merge-drivers');
  return 0;
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(USAGE);
    return 0;
  }
  const [command, ...rest] = argv;
  if (!command || command === '--quiet') return runInstall(argv.includes('--quiet'));
  if (command === 'driver') return runDriver(rest[0], rest.slice(1));
  if (command === 'install') return runInstall(rest.includes('--quiet'));
  if (command === 'status') return runStatus(rest.includes('--json'));
  return usageError(`unknown command "${command}"`);
}

process.exit(main(process.argv.slice(2)));
