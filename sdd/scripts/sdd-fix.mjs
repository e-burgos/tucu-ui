#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRegistry, registryLockFile, withRegistryLock, writeRegistry } from './lib/registry-io.mjs';
import { formatBindMarker } from './lib/session-registry.mjs';
import { buildUsage, filesFromShow, localDate, mergeFiles, normalizeCycleRef, parseTaskRequest, resolveSpecRef } from './lib/task-registry.mjs';

const SCRIPTS = fileURLToPath(new URL('.', import.meta.url));
const SDD = resolve(SCRIPTS, '..');
const REPO = resolve(SDD, '..');
const FIXES_FILE = join(SDD, 'fixes.json');
const TYPES = ['HOTFIX', 'BUGFIX', 'FIX', 'IMPROVEMENT'];
const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const OPEN_STATUSES = ['pending', 'in-progress'];
const FILES_PLACEHOLDER = '- _(pending: filled in by pnpm sdd:fix close)_';
const MAX_TITLE = 120;
const MAX_SEQUENCE = 9999;
const DEFAULT_HOURS = 1;
const DEFAULT_JUSTIFICATION = 'Change outside an open cycle, registered through the FIX GATE.';
const COMMON_BOOLEAN_FLAGS = ['json', 'help'];
const CREATE_VALUE_FLAGS = ['type', 'severity', 'author', 'hours', 'description', 'justification', 'cycle'];
const CLOSE_VALUE_FLAGS = ['files', 'commit', 'tokens', 'tokens-in', 'tokens-out', 'model', 'effort', 'agent', 'source', 'duration', 'batch', 'batch-tokens', 'pack-miss', 'test'];
const CLOSE_BOOLEAN_FLAGS = ['approx', 'force'];

const USAGE = `Usage: pnpm sdd:fix <spec-id|slug|-> "<title>" --type HOTFIX|BUGFIX|FIX|IMPROVEMENT --severity critical|high|medium|low \\
         [--author <user>] [--hours N] [--description "…"] [--justification "…"] [--cycle cycle-XX] [--json]
       pnpm sdd:fix close <FIX-id> (--files a,b | --commit <sha>[,<sha>]) \\
         (--tokens <total> | --tokens-in N --tokens-out M) --model <provider/model> --effort <level> --agent <role> \\
         [--source <usageSource>] [--approx] [--duration <minutes>] [--test "<reference>"] [--json]

  Opens a fix (status in-progress) in sdd/fixes.json and writes its document from the minimal template, in
  sdd/specs/<spec>/fixes/ for a spec (open or closed) or in sdd/fixes/ when the spec is "-".
  Id: FIX-<author>-<NNN of the spec>-<seq> or FIX-<author>-<seq> (seq has 3 digits, 4 from 1000).
  Author: --author, then git config github.user, then git config user.name (as a slug); otherwise it fails.
  Options take their value as the next argument or inline (--description=…); the value is never read as
  another option.
  Prints the SDD-BIND marker so the session is bound to the fix (with --json, also alone on stderr).
  close: records usage, resolved_at and the affected files (kept ones are merged), sets status implemented,
  fills the files section of the document and runs sdd:validate. A commit that only touches sdd/ is rejected.
  --json   → structured output for agents

Exits 0 ok, 1 validation red after the write, 2 usage, unknown fix, fix already closed, fix document already
present or unreadable sdd/fixes.json (nothing touched).`;

function usageError(message) {
  process.stderr.write(`[sdd:fix] ✗ ${message}\n`);
  process.exit(2);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function tokenizeOptions(argv, valueFlags, booleanFlags) {
  const options = [];
  const positional = [];
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === '-h') options.push({ name: 'help', value: true });
    else if (!token.startsWith('--')) positional.push(token);
    else {
      const [name, inline] = token.slice(2).split(/=(.*)/s);
      if (booleanFlags.includes(name)) options.push({ name, value: true });
      else if (valueFlags.includes(name)) {
        const value = inline ?? argv[++index];
        if (value === undefined) usageError(`--${name} needs a value`);
        options.push({ name, value });
      } else usageError(`unknown option --${name}`);
    }
  }
  return { options, positional };
}

const optionValue = (options, name) => options.findLast((option) => option.name === name)?.value;

function parseCreate(options, positional) {
  if (positional.length !== 2) usageError(`expected <spec|-> "<title>"\n${USAGE}`);
  const flags = Object.fromEntries(CREATE_VALUE_FLAGS.map((name) => [name, optionValue(options, name)]));
  return { spec: positional[0], title: positional[1].trim(), flags };
}

function checkCreate({ title, flags }) {
  if (!title) usageError('the title cannot be empty');
  if (title.length > MAX_TITLE) usageError(`the title has ${title.length} characters, the schema allows ${MAX_TITLE}`);
  if (!TYPES.includes(flags.type)) usageError(`--type must be one of ${TYPES.join('|')}`);
  if (!SEVERITIES.includes(flags.severity)) usageError(`--severity must be one of ${SEVERITIES.join('|')}`);
  if (flags.hours !== undefined && !(Number(flags.hours) >= 0)) usageError('--hours must be a non-negative number');
  if (flags.cycle !== undefined && !normalizeCycleRef(flags.cycle)) usageError(`invalid cycle "${flags.cycle}", use cycle-XX`);
}

function git(args) {
  const run = spawnSync('git', ['-C', REPO, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8' });
  return run.status === 0 ? run.stdout.trim() : null;
}

const slugOf = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

function authorFor(explicit) {
  if (explicit !== undefined) return slugOf(explicit) || usageError(`--author "${explicit}" has no usable characters (a-z, 0-9, -)`);
  const found = [() => git(['config', 'github.user']), () => git(['config', 'user.name'])].map((read) => slugOf(read())).find(Boolean);
  return found || usageError('cannot tell the author: pass --author <user>, or set git config github.user or git config user.name');
}

const specNumberOf = (specId) => /-(\d{3})-/.exec(specId)?.[1] ?? null;

function nextSequence(fixes, prefix) {
  const pattern = new RegExp(`^${prefix}-(\\d{3,4})$`);
  const taken = fixes.map((fix) => pattern.exec(String(fix.id))?.[1]).filter(Boolean).map(Number);
  const next = Math.max(0, ...taken) + 1;
  if (next > MAX_SEQUENCE) usageError(`${prefix} already has ${MAX_SEQUENCE} fixes; no sequence is left`);
  return String(next).padStart(3, '0');
}

function documentTemplate(id, title, description) {
  return `# ${id} — ${title}\n\n## Problema\n\n${description}\n\n## Solución aplicada\n\n### Archivos modificados\n\n${FILES_PLACEHOLDER}\n`;
}

function loadFixes() {
  const read = readRegistry(FIXES_FILE, () => ({ $schema: './schemas/fixes.schema.json', fixes: [] }));
  if (read.error) usageError(`sdd/fixes.json: ${read.error}. Fix the file (merge conflict markers?); nothing was written`);
  if (!Array.isArray(read.doc?.fixes)) usageError('sdd/fixes.json has no "fixes" array; nothing was written');
  return read;
}

function resolveSpecArg(query) {
  if (query === '-') return null;
  const index = readJson(join(SDD, 'specs', 'index.json'));
  if (!index) usageError('sdd/specs/index.json is missing or invalid');
  const resolved = resolveSpecRef(index.specs ?? [], query);
  if (resolved.error) usageError(resolved.error);
  return resolved.spec;
}

const withFixesLock = (work) => withRegistryLock(registryLockFile(REPO, 'fixes', FIXES_FILE), work);

function entryFor({ id, author, spec, documentPath, flags, title, description }) {
  return {
    id,
    author,
    spec_id: spec?.id ?? null,
    fix_document: documentPath,
    type: flags.type,
    severity: flags.severity,
    created_at: localDate(new Date()),
    resolved_at: null,
    title,
    estimation_hours: flags.hours === undefined ? DEFAULT_HOURS : Number(flags.hours),
    description,
    justification: flags.justification ?? DEFAULT_JUSTIFICATION,
    related_modules: spec?.module ? [spec.module] : [],
    affected_files: [],
    test_reference: null,
    status: 'in-progress',
    cycle: flags.cycle === undefined ? null : normalizeCycleRef(flags.cycle),
  };
}

function openLocked({ spec, author, flags, title }) {
  const { doc, format } = loadFixes();
  const number = spec ? specNumberOf(spec.id) : null;
  const prefix = number ? `FIX-${author}-${number}` : `FIX-${author}`;
  const id = `${prefix}-${nextSequence(doc.fixes, prefix)}`;
  const documentPath = `${spec ? `${spec.folder}/fixes` : 'sdd/fixes'}/${id.toLowerCase()}.md`;
  if (existsSync(join(REPO, documentPath))) usageError(`${documentPath} already exists: ${id} would overwrite it; nothing was written`);
  const description = flags.description ?? title;
  const entry = entryFor({ id, author, spec, documentPath, flags, title, description });
  mkdirSync(dirname(join(REPO, documentPath)), { recursive: true });
  writeFileSync(join(REPO, documentPath), documentTemplate(id, title, description), 'utf8');
  doc.fixes.push(entry);
  writeRegistry(FIXES_FILE, doc, format);
  return entry;
}

async function create(options, positional, json) {
  const request = parseCreate(options, positional);
  checkCreate(request);
  const { flags, title } = request;
  const spec = resolveSpecArg(request.spec);
  if (!spec && flags.cycle !== undefined) usageError('--cycle needs a spec');
  const author = authorFor(flags.author);
  const entry = await withFixesLock(() => openLocked({ spec, author, flags, title }));
  const marker = formatBindMarker({ kind: 'fix', fix: entry.id }, REPO);
  if (json) {
    console.log(JSON.stringify({ ok: true, fix: entry, marker }, null, 2));
    process.stderr.write(`${marker}\n`);
  } else console.log(`Opened ${entry.id} (${entry.type}, ${entry.severity}) · ${entry.fix_document}\n${marker}`);
}

function sddPrefix() {
  const top = git(['rev-parse', '--show-toplevel']);
  if (top === null) return 'sdd/';
  const rel = relative(top, SDD).split('\\').join('/');
  return rel ? `${rel}/` : '';
}

function filesOfCommits(commits) {
  const prefix = sddPrefix();
  return commits.flatMap((sha) => {
    if (git(['rev-parse', '--verify', '--quiet', `${sha}^{commit}`]) === null) usageError(`commit "${sha}" does not exist in this repository`);
    return filesFromShow(git(['show', '--name-only', '--format=', '--first-parent', '-m', sha]) ?? '', prefix);
  });
}

const asTaskToken = ({ name, value }) => (value === true ? `--${name}` : `--${name}=${value}`);

function parseClose(options, positional) {
  if (positional.length !== 1) usageError(`close needs exactly one FIX id\n${USAGE}`);
  const taskOptions = options.filter((option) => option.name !== 'test').map(asTaskToken);
  const parsed = parseTaskRequest(['-', 'cycle-01', 'TASK-001', 'done', ...taskOptions]);
  if (!parsed.ok) usageError(`${parsed.message}\n${USAGE}`);
  return { fixId: positional[0], request: parsed.request, test: optionValue(options, 'test') };
}

function documentWithFiles(path, files) {
  if (!existsSync(path) || files.length === 0) return;
  const text = readFileSync(path, 'utf8');
  if (!text.includes(FILES_PLACEHOLDER)) return;
  writeFileSync(path, text.replace(FILES_PLACEHOLDER, files.map((file) => `- \`${file}\``).join('\n')), 'utf8');
}

function validateKit() {
  const run = spawnSync(process.execPath, [join(SCRIPTS, 'validate-sdd.mjs')], { encoding: 'utf8', cwd: REPO });
  return { status: run.status, output: `${run.stdout ?? ''}${run.stderr ?? ''}`.trim() };
}

function closeLocked({ fixId, request, test }) {
  const { doc, format } = loadFixes();
  const entry = doc.fixes.find((fix) => fix.id === fixId);
  if (!entry) usageError(`${fixId} is not in sdd/fixes.json`);
  if (!OPEN_STATUSES.includes(entry.status)) usageError(`${fixId} is ${entry.status}, not open (pending | in-progress)`);
  const affected = mergeFiles(entry.affected_files ?? [], request.files, filesOfCommits(request.commits));
  if (affected.length === 0) usageError(`no affected files: ${request.commits.join(', ')} only touch sdd/. Pass --files or the commit with the code of the fix; nothing was written`);
  Object.assign(entry, {
    status: 'implemented',
    resolved_at: localDate(new Date()),
    affected_files: affected,
    test_reference: test ?? entry.test_reference ?? null,
    usage: buildUsage(request),
  });
  writeRegistry(FIXES_FILE, doc, format);
  documentWithFiles(join(REPO, entry.fix_document), affected);
  return entry;
}

async function close(options, positional, json) {
  const parsed = parseClose(options, positional);
  const entry = await withFixesLock(() => closeLocked(parsed));
  const validation = validateKit();
  if (validation.status !== 0) {
    process.stderr.write(`${parsed.fixId} closed in sdd/fixes.json; validation is red (errors below may be unrelated to this fix)\n${validation.output}\n`);
    process.exit(1);
  }
  const total = entry.usage.tokens_total ?? entry.usage.tokens_in + entry.usage.tokens_out;
  if (json) console.log(JSON.stringify({ ok: true, fix: entry }, null, 2));
  else console.log(`${parsed.fixId} implemented · ${entry.affected_files.length} files · ${total.toLocaleString('en-US')} tokens · validate OK`);
}

async function main(argv) {
  if (argv.length === 0) usageError(USAGE);
  const closing = argv[0] === 'close';
  const { options, positional } = closing
    ? tokenizeOptions(argv.slice(1), CLOSE_VALUE_FLAGS, [...COMMON_BOOLEAN_FLAGS, ...CLOSE_BOOLEAN_FLAGS])
    : tokenizeOptions(argv, CREATE_VALUE_FLAGS, COMMON_BOOLEAN_FLAGS);
  if (optionValue(options, 'help')) return console.log(USAGE);
  const json = Boolean(optionValue(options, 'json'));
  const rest = options.filter((option) => !COMMON_BOOLEAN_FLAGS.includes(option.name));
  return closing ? close(rest, positional, json) : create(rest, positional, json);
}

main(process.argv.slice(2)).catch((error) => usageError(error.message));
