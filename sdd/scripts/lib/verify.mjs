export const LEVELS = ['quick', 'full'];
export const APP_ID_RE = /^(apps|libs|tools)\/[a-z][a-z0-9-]*$/;
export const UNIT_RE = /^(TASK-\d{3}|B-\d{2})$/;
export const TAIL_LINES = 40;
const META_KEYS = new Set(['$schema', '_description']);

export const appIdsOf = (config) => Object.keys(config ?? {}).filter((key) => !META_KEYS.has(key));

export function resolveEntryId(config, query) {
  const ids = appIdsOf(config);
  if (ids.includes(query)) return { id: query };
  const byName = ids.filter((id) => id.slice(id.indexOf('/') + 1) === query);
  if (byName.length === 1) return { id: byName[0] };
  if (byName.length > 1) return { error: 'ambiguous', candidates: byName };
  return { error: 'missing', candidates: ids };
}

export function logicalIdsOf(globalJson) {
  const monorepo = globalJson?.monorepo ?? {};
  return ['apps', 'libs', 'tools'].flatMap((bucket) =>
    Object.keys(monorepo[bucket] ?? {}).map((name) => `${bucket}/${name}`),
  );
}

export function shellQuote(value, platform = process.platform) {
  if (platform === 'win32') return `"${value.replace(/"/g, '\\"')}"`;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export const hasFilesPlaceholder = (command) => command.includes('{files}');

const WINDOWS_UNSAFE_FILE_CHARS = /["%^&|<>!]/;

export const fileArgument = (file) => (file.startsWith('-') ? `./${file}` : file);

export const unsafeFileName = (files, platform = process.platform) =>
  platform === 'win32' ? (files ?? []).find((file) => WINDOWS_UNSAFE_FILE_CHARS.test(file)) ?? null : null;

export function expandFiles(command, files, platform = process.platform) {
  if (!hasFilesPlaceholder(command)) return command;
  if (!files || files.length === 0) return null;
  const joined = files.map((file) => shellQuote(fileArgument(file), platform)).join(' ');
  return command.split('{files}').join(joined);
}

export const MAX_WORKERS_PLACEHOLDER = '{max_workers}';

export function parseMaxWorkers(raw) {
  const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}

export function defaultMaxWorkers(cpuCount) {
  return Math.max(1, Math.floor(cpuCount / 2));
}

const isUnset = (raw) => raw === undefined || raw === null || String(raw).trim() === '';

const ignoredEnvNote = (raw) => (isUnset(raw) ? {} : { note: `SDD_MAX_WORKERS="${raw}" ignored — use an integer >= 1` });

export function resolveMaxWorkers({ flag, env, configured, cpuCount }) {
  const fromFlag = parseMaxWorkers(flag);
  if (fromFlag !== null) return { value: fromFlag, source: 'flag' };
  const fromEnv = parseMaxWorkers(env);
  if (fromEnv !== null) return { value: fromEnv, source: 'SDD_MAX_WORKERS' };
  const fromConfig = parseMaxWorkers(configured);
  if (fromConfig !== null) return { value: fromConfig, source: 'global.json', ...ignoredEnvNote(env) };
  return { value: defaultMaxWorkers(cpuCount), source: 'default', ...ignoredEnvNote(env) };
}

const SEPARATOR_RE = /\s*(?:&&|\|\||;|\n)\s*/g;
const SUBSHELL_RE = /[()`]/;
const PIPE_RE = /\|/;
const TEST_RUNNER_RE = /(?:^|[\s/(])(?:vitest|jest)(?=$|[\s)])/;
const JEST_RE = /(?:^|[\s/(])jest(?=$|[\s)])/;
const JEST_CAP_FLAG_RE = /(?:^|\s)(?:--runInBand|-i|-w)(?=$|[\s=])/;
const NX_FANOUT_RE = /(?:^|[\s/(])nx\s+(?:run-many|affected)(?=$|\s)/;
const WORKERS_FLAG_RE = /--max-?workers\b/i;
const PARALLEL_FLAG_RE = /--parallel\b/;
const END_OF_OPTIONS_RE = /\s--(?=\s|$)/;

function maskQuoted(text) {
  let masked = '';
  let quote = null;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '\\' && quote !== "'" && index + 1 < text.length) {
      masked += '__';
      index++;
    } else if (quote) {
      if (char === quote) quote = null;
      masked += '_';
    } else if (char === '"' || char === "'") {
      quote = char;
      masked += '_';
    } else masked += char;
  }
  return quote ? null : masked;
}

function splitSegments(command, masked) {
  const parts = [];
  let start = 0;
  for (const match of masked.matchAll(SEPARATOR_RE)) {
    parts.push({ text: command.slice(start, match.index), bare: masked.slice(start, match.index) });
    parts.push({ separator: command.slice(match.index, match.index + match[0].length) });
    start = match.index + match[0].length;
  }
  parts.push({ text: command.slice(start), bare: masked.slice(start) });
  return parts;
}

const runnerAlreadyCapped = (bare) => WORKERS_FLAG_RE.test(bare) || (JEST_RE.test(bare) && JEST_CAP_FLAG_RE.test(bare));

function insertFlag({ text, bare }, from, flag) {
  const optionsEnd = END_OF_OPTIONS_RE.exec(bare.slice(from));
  if (!optionsEnd) return `${text.trimEnd()} ${flag}`;
  const at = from + optionsEnd.index;
  return `${text.slice(0, at)} ${flag}${text.slice(at)}`;
}

function limitSegment(segment, workers) {
  const runner = TEST_RUNNER_RE.exec(segment.bare);
  const fanout = runner ? null : NX_FANOUT_RE.exec(segment.bare);
  if (!runner && !fanout) return { text: segment.text, state: 'other' };
  if (PIPE_RE.test(segment.bare)) return { text: segment.text, state: 'unsafe' };
  if (runner) {
    if (runnerAlreadyCapped(segment.bare)) return { text: segment.text, state: 'limited' };
    return { text: insertFlag(segment, runner.index, `--maxWorkers=${workers}`), state: 'limited' };
  }
  if (PARALLEL_FLAG_RE.test(segment.bare)) return { text: segment.text, state: 'limited' };
  return { text: insertFlag(segment, fanout.index, `--parallel=${workers}`), state: 'limited' };
}

const limitPart = (part, workers) => (part.separator === undefined ? limitSegment(part, workers) : { text: part.separator, state: 'separator' });

export function applyMaxWorkers(command, workers) {
  if (command.includes(MAX_WORKERS_PLACEHOLDER)) {
    return { command: command.split(MAX_WORKERS_PLACEHOLDER).join(String(workers)), limited: true };
  }
  const masked = maskQuoted(command);
  if (masked === null || SUBSHELL_RE.test(masked)) return { command, limited: false };
  const parts = splitSegments(command, masked).map((part) => limitPart(part, workers));
  const limited = parts.some((part) => part.state === 'limited') && !parts.some((part) => part.state === 'unsafe');
  return { command: parts.map((part) => part.text).join(''), limited };
}

export function acceptsAppendedWorkers(script) {
  const masked = typeof script === 'string' ? maskQuoted(script) : null;
  if (masked === null || SUBSHELL_RE.test(masked) || PIPE_RE.test(masked)) return false;
  if (splitSegments(script, masked).length > 1) return false;
  const runner = TEST_RUNNER_RE.exec(masked);
  return Boolean(runner) && !runnerAlreadyCapped(masked) && !END_OF_OPTIONS_RE.test(masked.slice(runner.index));
}

export function limitCommands(commands, workers) {
  const applied = commands.map((command) => applyMaxWorkers(command, workers));
  return {
    commands: applied.map((entry) => entry.command),
    unlimited: commands.filter((_, index) => !applied[index].limited),
  };
}

export const workersAdvice = (unlimited) =>
  `⚠ max workers not applied to: ${unlimited.join(' · ')} — add ${MAX_WORKERS_PLACEHOLDER} (e.g. --maxWorkers=${MAX_WORKERS_PLACEHOLDER})`;

const cappedValue = (current, workers) => {
  const own = parseMaxWorkers(current);
  return String(own === null ? workers : Math.min(own, workers));
};

export function workersEnv(workers, env = {}) {
  return { SDD_MAX_WORKERS: cappedValue(env.SDD_MAX_WORKERS, workers), NX_PARALLEL: cappedValue(env.NX_PARALLEL, workers) };
}

export function parseFilesOption(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function normalizeCycleId(raw) {
  const match = /^(?:cycle-)?(\d{1,2})$/.exec(String(raw ?? ''));
  return match ? `cycle-${match[1].padStart(2, '0')}` : null;
}

export function specMatches(specId, query) {
  return specId === query || specId.endsWith(`-${query}`) || specId.includes(query);
}

export function selectCycle(candidates, { app, spec, cycle }) {
  const explicit = Boolean(spec || cycle);
  const matching = candidates.filter((candidate) => {
    if (spec && !specMatches(candidate.spec, spec)) return false;
    if (cycle && candidate.cycle !== cycle) return false;
    if (explicit) return true;
    return candidate.status === 'in-progress' && (candidate.apps ?? []).includes(app);
  });
  if (matching.length === 1) return { cycle: matching[0] };
  return {
    cycle: null,
    reason: matching.length === 0 ? 'none' : 'ambiguous',
    candidates: matching.map((candidate) => `${candidate.spec}/${candidate.cycle}`),
  };
}

export const isSddPath = (path, prefix = 'sdd/') => path.replace(/\\/g, '/').startsWith(prefix);

export function parseStatusZ(output) {
  const entries = output.split('\0').filter(Boolean);
  const paths = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    const status = entry.slice(0, 2);
    paths.push(entry.slice(3));
    if (status.includes('R') || status.includes('C')) index += 1;
  }
  return paths;
}

export const nonSddPaths = (paths, prefix) => paths.filter((path) => !isSddPath(path, prefix));

export const resultFileName = (unit, level) => `${unit ?? 'cycle'}-${level}.json`;

export const appDirName = (app) => app.replace(/\//g, '-');

export const allSkipped = (commands) => commands.length > 0 && commands.every((command) => command.skipped);

export function buildResult({ app, level, unit, commit, dirty, startedAt, durationMs, commands, maxWorkers }) {
  return {
    app,
    level,
    unit: unit ?? 'cycle',
    ok: commands.every((command) => command.skipped || command.exit_code === 0),
    commit,
    dirty,
    started_at: startedAt,
    duration_ms: durationMs,
    ...(maxWorkers === undefined ? {} : { max_workers: maxWorkers }),
    commands,
  };
}

function reusableForms(declared, storedWorkers) {
  const workers = parseMaxWorkers(storedWorkers);
  return workers === null ? [declared] : [declared, applyMaxWorkers(declared, workers).command];
}

const entryMatches = (entry, declared, storedWorkers) =>
  Boolean(entry) &&
  entry.skipped !== true &&
  (entry.declared === declared || reusableForms(declared, storedWorkers).includes(entry.command));

const sameCommands = (previous, declared) =>
  Array.isArray(previous.commands) &&
  previous.commands.length === declared.length &&
  previous.commands.every((entry, index) => entryMatches(entry, declared[index], previous.max_workers));

export function canReuse(previous, { app, changedSincePrevious, dirtyNow, prefix, commands }) {
  if (!previous || previous.ok !== true || previous.level !== 'full') return false;
  if (previous.app !== app || !previous.commit) return false;
  if (!sameCommands(previous, commands ?? [])) return false;
  if ((previous.dirty ?? []).length > 0) return false;
  if (changedSincePrevious === null || changedSincePrevious === undefined) return false;
  return nonSddPaths(changedSincePrevious, prefix).length === 0 && nonSddPaths(dirtyNow, prefix).length === 0;
}

export function pickReusableCandidates(results, app) {
  return results
    .filter((result) => result && result.app === app && result.level === 'full' && result.ok === true)
    .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
}

export function tailOf(text, lines = TAIL_LINES) {
  const all = text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  return all.slice(-lines).join('\n');
}

export function formatDuration(ms) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export function commandLine(command) {
  const mark = command.skipped ? '–' : command.exit_code === 0 ? '✔' : '✘';
  const suffix = command.skipped ? 'skipped (needs --files)' : formatDuration(command.duration_ms);
  return `${mark} ${command.command} (${suffix})`;
}

function nxCommand(targets, name) {
  return `pnpm nx run-many -t ${targets.join(' ')} -p ${name}`;
}

const WORKERS_SEED = ` --maxWorkers=${MAX_WORKERS_PLACEHOLDER}`;

const seededCommand = (scripts, script, runner) =>
  script === 'test' && acceptsAppendedWorkers(scripts.test) ? `${runner(script)}${WORKERS_SEED}` : runner(script);

function scriptCommands(scripts, wanted, runner) {
  return wanted.filter((script) => script in scripts).map((script) => seededCommand(scripts, script, runner));
}

export const INFERRED_SCRIPTS = ['lint', 'typecheck', 'test', 'build'];

export const isStandaloneTool = (tool) => String(tool ?? '').startsWith('none (standalone');

const bucketOf = (id) => id.slice(0, id.indexOf('/'));

function nxEntry(name) {
  return {
    quick: [nxCommand(['lint', 'test'], name)],
    full: [nxCommand(['lint', 'test', 'build'], name)],
    full_exclusive: true,
  };
}

function scriptSourceOf({ hasDir, packageJson, rootPackageJson, standalone, id }) {
  if (hasDir) return packageJson;
  return standalone && bucketOf(id) === 'apps' ? rootPackageJson : null;
}

export function inferEntry({ id, name, nx, hasProjectJson, packageJson, rootPackageJson, hasDir, standalone }) {
  if (nx) return hasProjectJson || packageJson ? nxEntry(name) : null;
  const source = scriptSourceOf({ hasDir, packageJson, rootPackageJson, standalone, id });
  if (!source?.scripts) return null;
  const run = hasDir && source.name ? (script) => `pnpm --filter ${source.name} run ${script}` : (script) => `pnpm run ${script}`;
  const quick = scriptCommands(source.scripts, ['lint', 'typecheck', 'test'], run);
  const full = scriptCommands(source.scripts, INFERRED_SCRIPTS, run);
  const entry = {};
  if (quick.length) entry.quick = quick;
  if (full.length) entry.full = full;
  return entry.quick || entry.full ? entry : null;
}

export function whyNoEntry({ id, nx, hasProjectJson, packageJson, hasDir, standalone }) {
  const again = 'run pnpm sdd:verify --init again once it has code';
  if (nx) return `not an nx project yet (no project.json or package.json) — ${again}`;
  if (!hasDir && !(standalone && bucketOf(id) === 'apps')) {
    return standalone ? `no directory of its own in a standalone repo — ${again}` : `no directory yet — ${again}`;
  }
  if (hasDir && !packageJson) return `no package.json in its directory — ${again}`;
  return `no ${INFERRED_SCRIPTS.slice(0, -1).join(', ')} or build script in its package.json — add one and ${again}`;
}

export function descendantsOf(pid, listChildren) {
  const found = [];
  for (const child of listChildren(pid)) found.push(...descendantsOf(child, listChildren), child);
  return found;
}
