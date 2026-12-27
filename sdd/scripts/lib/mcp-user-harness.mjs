import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { containerState, planRemove, planUpsert, readMcpConfig, writeMcpConfig } from '../mcp-config.mjs';
import { machineHome, machinePaths, userHome } from './mcp-machine.mjs';

export const USER_SERVER_NAME = 'sdd';
const CLAUDE_TIMEOUT_MS = 20000;
const CLAUDE_GET_FAILED = 'claude mcp get failed';
const NOT_FOUND_RE = /not found|no mcp server/i;
const ALREADY_EXISTS_RE = /already exists/i;
const WINDOWS_CLAUDE = ['claude.exe', 'claude.cmd', 'claude.bat'];
const CMD_META = /([()\][%!^"`<>&|;, *?])/g;
const VSCODE_FLAVORS = ['Code', 'Code - Insiders'];

const result = (harness, state, extra = {}) => ({ harness, state, ...extra });
const firstLine = (text) => String(text ?? '').trim().split('\n')[0] ?? '';

export function makeContext({ env = process.env, platform = process.platform } = {}) {
  return { env, platform, home: userHome(env), machine: machinePaths(machineHome(env)) };
}

const serverEntry = (ctx) => ({ command: 'node', args: [ctx.machine.entry] });
const isOwnEntry = (ctx) => (entry) =>
  entry !== null && typeof entry === 'object' && entry.command === 'node' && Array.isArray(entry.args) && entry.args.includes(ctx.machine.entry);

function jsonFileState(file, container, ctx) {
  const config = readMcpConfig(file, USER_SERVER_NAME);
  if (config.state === 'missing') return { state: 'missing' };
  if (config.state === 'broken') return { state: 'broken', detail: `${file} is not valid JSON (${config.reason}) — left as is` };
  if (containerState(config.doc, container) === 'invalid') return { state: 'broken', detail: `${file} has a "${container}" section that is not an object — left as is` };
  const entry = config.doc[container]?.[USER_SERVER_NAME];
  if (entry === undefined) return { state: 'missing' };
  return isOwnEntry(ctx)(entry) ? { state: 'registered' } : { state: 'broken', detail: `${file} has its own "${USER_SERVER_NAME}" entry — kept as is` };
}

function jsonFileApply(file, container, entry, ctx, enabled) {
  const config = readMcpConfig(file, USER_SERVER_NAME);
  if (config.state === 'broken') return jsonFileState(file, container, ctx);
  const doc = config.state === 'ok' ? config.doc : {};
  if (!enabled && config.state === 'missing') return { state: 'missing', changed: false };
  const plan = enabled
    ? planUpsert(doc, container, USER_SERVER_NAME, entry, isOwnEntry(ctx))
    : planRemove(doc, container, USER_SERVER_NAME, isOwnEntry(ctx));
  if (plan.outcome === 'custom' || plan.outcome === 'invalid-container') return jsonFileState(file, container, ctx);
  const changed = ['created', 'updated', 'removed'].includes(plan.outcome) ? writeMcpConfig(file, plan.doc) : false;
  return { state: enabled ? 'registered' : 'missing', changed };
}

function worst(states) {
  const order = ['broken', 'missing', 'registered'];
  return order.find((state) => states.some((item) => item.state === state)) ?? 'missing';
}

function combine(harness, parts, changed = false) {
  const details = parts.map((part) => part.detail).filter(Boolean);
  return result(harness, worst(parts), { ...(details.length ? { detail: details.join('; ') } : {}), ...(changed ? { changed: true } : {}) });
}

const isInside = (path, dir) => {
  const rel = relative(dir, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

function redirectedConfigDir(ctx) {
  const current = ctx.env.CLAUDE_CONFIG_DIR;
  if (!current || isInside(resolve(current), ctx.home)) return current;
  return join(ctx.home, '.claude');
}

export function claudeEnv(ctx) {
  if (!ctx.env.SDD_USER_HOME) return ctx.env;
  const configDir = redirectedConfigDir(ctx);
  return { ...ctx.env, HOME: ctx.home, USERPROFILE: ctx.home, ...(configDir ? { CLAUDE_CONFIG_DIR: configDir } : {}) };
}

const claudeCwd = (ctx) => [ctx.machine.home, ctx.home].find((dir) => existsSync(dir)) ?? tmpdir();

function pathDirs(env) {
  const key = Object.keys(env).find((name) => name.toUpperCase() === 'PATH');
  return String(key ? env[key] : '').split(';').filter(Boolean);
}

function findWindowsClaude(env) {
  for (const dir of pathDirs(env)) {
    const found = WINDOWS_CLAUDE.map((name) => join(dir, name)).find((file) => existsSync(file));
    if (found) return found;
  }
  return null;
}

const escapeCmdMeta = (text) => text.replace(CMD_META, '^$1');
const quoteCmdArgument = (arg) => escapeCmdMeta(escapeCmdMeta(`"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1')}"`));

export function claudeInvocation(ctx, args) {
  if (ctx.platform !== 'win32') return { command: 'claude', args, options: {} };
  const file = findWindowsClaude(ctx.env);
  if (file === null) return null;
  if (/\.exe$/i.test(file)) return { command: file, args, options: {} };
  const line = [escapeCmdMeta(file), ...args.map(quoteCmdArgument)].join(' ');
  const shell = ctx.env.ComSpec ?? ctx.env.COMSPEC ?? 'cmd.exe';
  return { command: shell, args: ['/d', '/s', '/c', `"${line}"`], options: { windowsVerbatimArguments: true } };
}

function runClaude(ctx, args) {
  const invocation = claudeInvocation(ctx, args);
  if (invocation === null) return { error: new Error('claude is not in PATH'), status: null, stdout: '', stderr: '' };
  return spawnSync(invocation.command, invocation.args, {
    ...invocation.options,
    cwd: claudeCwd(ctx),
    env: claudeEnv(ctx),
    encoding: 'utf8',
    timeout: CLAUDE_TIMEOUT_MS,
    windowsHide: true,
  });
}

const claudeFailure = (run) => firstLine(run.error?.message ?? (run.stderr || run.stdout));

function claudeUserConfigEntry(ctx) {
  const configDir = claudeEnv(ctx).CLAUDE_CONFIG_DIR;
  const files = [configDir ? join(configDir, '.claude.json') : null, join(ctx.home, '.claude.json')].filter(Boolean);
  for (const file of files) {
    const config = readMcpConfig(file, USER_SERVER_NAME);
    const entry = config.state === 'ok' ? config.doc.mcpServers?.[USER_SERVER_NAME] : undefined;
    if (entry !== undefined) return entry;
  }
  return null;
}

function claudeExisting(ctx, reason) {
  if (isOwnEntry(ctx)(claudeUserConfigEntry(ctx))) return result('claude', 'registered');
  return result('claude', 'broken', { detail: `claude already has a "${USER_SERVER_NAME}" server (${reason}) — kept as is; check it with claude mcp get ${USER_SERVER_NAME}` });
}

const claude = {
  id: 'claude',
  detect(ctx) {
    const run = runClaude(ctx, ['--version']);
    return !run.error && run.status === 0;
  },
  state(ctx) {
    const run = runClaude(ctx, ['mcp', 'get', USER_SERVER_NAME]);
    if (run.error) return result('claude', 'broken', { detail: `${CLAUDE_GET_FAILED}: ${firstLine(run.error.message)}` });
    if (run.status !== 0) return result('claude', 'missing');
    const text = `${run.stdout}`;
    if (!/scope:\s*user/i.test(text)) return result('claude', 'missing');
    return text.includes(ctx.machine.entry)
      ? result('claude', 'registered')
      : result('claude', 'broken', { detail: `claude has its own user-scope "${USER_SERVER_NAME}" server — kept as is` });
  },
  register(ctx) {
    const before = claude.state(ctx);
    if (before.state !== 'missing') return before;
    const run = runClaude(ctx, ['mcp', 'add', '--scope', 'user', USER_SERVER_NAME, '--', 'node', ctx.machine.entry]);
    if (!run.error && run.status === 0) return result('claude', 'registered', { changed: true });
    const reason = claudeFailure(run);
    if (!run.error && ALREADY_EXISTS_RE.test(reason)) return claudeExisting(ctx, reason);
    return result('claude', 'broken', { detail: `claude mcp add failed: ${reason}` });
  },
  unregister(ctx) {
    const before = claude.state(ctx);
    if (before.state === 'broken' && before.detail.startsWith(CLAUDE_GET_FAILED)) return { ...before, keepsServer: true };
    if (before.state !== 'registered') return before;
    const run = runClaude(ctx, ['mcp', 'remove', '--scope', 'user', USER_SERVER_NAME]);
    if (!run.error && run.status === 0) return result('claude', 'missing', { changed: true });
    const reason = claudeFailure(run);
    if (!run.error && NOT_FOUND_RE.test(reason)) return result('claude', 'missing');
    return result('claude', 'broken', { detail: `claude mcp remove failed: ${reason}`, keepsServer: true });
  },
};

const geminiDir = (ctx) => join(ctx.home, '.gemini');
const geminiFile = (ctx) => join(geminiDir(ctx), 'settings.json');

const gemini = {
  id: 'gemini',
  detect: (ctx) => existsSync(geminiDir(ctx)),
  state: (ctx) => combine('gemini', [jsonFileState(geminiFile(ctx), 'mcpServers', ctx)]),
  register: (ctx) => {
    const applied = jsonFileApply(geminiFile(ctx), 'mcpServers', serverEntry(ctx), ctx, true);
    return combine('gemini', [applied], applied.changed);
  },
  unregister: (ctx) => {
    const applied = jsonFileApply(geminiFile(ctx), 'mcpServers', serverEntry(ctx), ctx, false);
    return combine('gemini', [applied], applied.changed);
  },
};

const antigravityDirs = (ctx) => [join(geminiDir(ctx), 'config'), join(geminiDir(ctx), 'antigravity')];
const antigravityFile = (ctx) => join(geminiDir(ctx), 'config', 'mcp_config.json');

function antigravityApply(ctx, enabled) {
  const applied = jsonFileApply(antigravityFile(ctx), 'mcpServers', serverEntry(ctx), ctx, enabled);
  return combine('antigravity', [applied], applied.changed);
}

const antigravity = {
  id: 'antigravity',
  detect: (ctx) => antigravityDirs(ctx).some((dir) => existsSync(dir)),
  state: (ctx) => combine('antigravity', [jsonFileState(antigravityFile(ctx), 'mcpServers', ctx)]),
  register: (ctx) => antigravityApply(ctx, true),
  unregister: (ctx) => antigravityApply(ctx, false),
};

function windowsAppData(ctx) {
  const roaming = join(ctx.home, 'AppData', 'Roaming');
  return ctx.env.SDD_USER_HOME ? roaming : (ctx.env.APPDATA ?? roaming);
}

function vscodeUserDirs(ctx) {
  const base = {
    darwin: () => join(ctx.home, 'Library', 'Application Support'),
    linux: () => join(ctx.home, '.config'),
    win32: () => windowsAppData(ctx),
  }[ctx.platform]?.();
  if (!base) return [];
  return VSCODE_FLAVORS.map((flavor) => join(base, flavor, 'User')).filter((dir) => existsSync(dir));
}

const vscodeEntry = (ctx) => ({ type: 'stdio', ...serverEntry(ctx) });

const vscode = {
  id: 'vscode',
  detect: (ctx) => vscodeUserDirs(ctx).length > 0,
  state: (ctx) => combine('vscode', vscodeUserDirs(ctx).map((dir) => jsonFileState(join(dir, 'mcp.json'), 'servers', ctx))),
  register(ctx) {
    const parts = vscodeUserDirs(ctx).map((dir) => jsonFileApply(join(dir, 'mcp.json'), 'servers', vscodeEntry(ctx), ctx, true));
    return combine('vscode', parts, parts.some((part) => part.changed));
  },
  unregister(ctx) {
    const parts = vscodeUserDirs(ctx).map((dir) => jsonFileApply(join(dir, 'mcp.json'), 'servers', vscodeEntry(ctx), ctx, false));
    return combine('vscode', parts, parts.some((part) => part.changed));
  },
};

const TOML_KEY_PART = String.raw`(?:[A-Za-z0-9_-]+|"(?:[^"\\]|\\.)*"|'[^']*')`;
const TOML_KEY_PATH = String.raw`${TOML_KEY_PART}(?:\s*\.\s*${TOML_KEY_PART})*`;
const TOML_HEADER = new RegExp(String.raw`^\s*(\[\[?)\s*(${TOML_KEY_PATH})\s*\]\]?\s*(?:#.*)?$`);
const TOML_ASSIGNMENT = new RegExp(String.raw`^\s*(${TOML_KEY_PATH})\s*=\s*(.*)$`);
const TOML_KEY_PARTS = new RegExp(TOML_KEY_PART, 'g');
const TOML_STRINGS = /"(?:[^"\\]|\\.)*"|'[^']*'/g;
const TOML_FENCES = ['"""', "'''"];
const CODEX_COMMAND_LINE = /^\s*command\s*=\s*"node"\s*(?:#.*)?$/;
const CODEX_ARGS_LINE = /^\s*args\s*=\s*\[\s*("(?:[^"\\]|\\.)*")\s*,?\s*\]\s*(?:#.*)?$/;
const MACHINE_ENTRY_RE = /[\\/]mcp[\\/]server[\\/]sdd-mcp\.mjs$/;
const SDD_TABLE = ['mcp_servers', USER_SERVER_NAME];

const tomlString = (value) => `"${String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
const codexDir = (ctx) => join(ctx.home, '.codex');
const codexFile = (ctx) => join(codexDir(ctx), 'config.toml');
const isBlankOrComment = (line) => /^\s*(?:#.*)?$/.test(line);
const startsWithPath = (path, prefix) => prefix.every((part, index) => path[index] === part);
const samePath = (left, right) => left.length === right.length && startsWithPath(left, right);
const countOf = (text, needle) => text.split(needle).length - 1;

function unquoteKey(part) {
  if (part.startsWith("'")) return part.slice(1, -1);
  if (!part.startsWith('"')) return part;
  try {
    return JSON.parse(part);
  } catch {
    return part.slice(1, -1);
  }
}

const keyParts = (path) => path.match(TOML_KEY_PARTS).map(unquoteKey);

function bracketDepth(text) {
  const bare = text.replace(TOML_STRINGS, '').replace(/#.*$/, '');
  return countOf(bare, '[') + countOf(bare, '{') - countOf(bare, ']') - countOf(bare, '}');
}

const openFence = (value) => TOML_FENCES.find((fence) => countOf(value, fence) % 2 === 1) ?? null;

function scanToml(lines) {
  const items = [];
  let table = [];
  let depth = 0;
  let fence = null;
  lines.forEach((line, index) => {
    if (fence) {
      if (countOf(line, fence) % 2 === 1) fence = null;
      return;
    }
    if (depth > 0) {
      depth += bracketDepth(line);
      return;
    }
    const header = TOML_HEADER.exec(line);
    if (header) {
      table = keyParts(header[2]);
      items.push({ index, kind: header[1] === '[[' ? 'array' : 'table', path: table });
      return;
    }
    const assignment = TOML_ASSIGNMENT.exec(line);
    if (!assignment) return;
    items.push({ index, kind: 'key', table, path: [...table, ...keyParts(assignment[1])] });
    fence = openFence(assignment[2]);
    if (!fence) depth = Math.max(0, bracketDepth(assignment[2]));
  });
  return items;
}

function isForeignSdd(item) {
  if (item.kind === 'key') return samePath(item.path, ['mcp_servers']) || (startsWithPath(item.path, SDD_TABLE) && !samePath(item.table, SDD_TABLE));
  return startsWithPath(item.path, SDD_TABLE) && (item.kind === 'array' || item.path.length > SDD_TABLE.length);
}

function codexRead(ctx) {
  const file = codexFile(ctx);
  if (!existsSync(file)) return { state: 'missing', text: '' };
  try {
    return { state: 'ok', text: readFileSync(file, 'utf8') };
  } catch (error) {
    return { state: 'broken', detail: `${file} is unreadable (${firstLine(error.message)}) — left as is` };
  }
}

function codexBlockEnd(lines, start) {
  const next = lines.findIndex((line, index) => index > start && line.trimStart().startsWith('['));
  return next === -1 ? lines.length : next;
}

function decodeTomlString(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function codexBlockArgs(body) {
  const keys = body.filter((line) => !isBlankOrComment(line));
  const command = keys.filter((line) => CODEX_COMMAND_LINE.test(line));
  const args = keys.map((line) => CODEX_ARGS_LINE.exec(line)).filter(Boolean);
  if (keys.length !== 2 || command.length !== 1 || args.length !== 1) return null;
  return decodeTomlString(args[0][1]);
}

function codexBlockState(ctx, lines, start) {
  const end = codexBlockEnd(lines, start);
  const entry = codexBlockArgs(lines.slice(start + 1, end));
  if (entry === ctx.machine.entry) return { state: 'registered', range: { start, end } };
  if (typeof entry === 'string' && MACHINE_ENTRY_RE.test(entry)) return { state: 'stale', range: { start, end } };
  return { state: 'broken', detail: `${codexFile(ctx)} has its own "${USER_SERVER_NAME}" server — kept as is` };
}

const BROKEN_FORM_HINT = 'kept as is; use a plain [mcp_servers.sdd] table or remove it to let the kit register it';

function codexInspect(ctx) {
  const read = codexRead(ctx);
  if (read.state !== 'ok') return read;
  const lines = read.text.split(/\r?\n/);
  const items = scanToml(lines);
  const tables = items.filter((item) => item.kind === 'table' && samePath(item.path, SDD_TABLE));
  if (items.some(isForeignSdd) || tables.length > 1) {
    return { state: 'broken', detail: `${codexFile(ctx)} defines "${USER_SERVER_NAME}" or mcp_servers in a form the kit does not edit — ${BROKEN_FORM_HINT}` };
  }
  if (tables.length === 0) return { state: 'missing', text: read.text, lines };
  return { text: read.text, lines, ...codexBlockState(ctx, lines, tables[0].index) };
}

function writeText(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
  try {
    writeFileSync(tmp, text, 'utf8');
    renameSync(tmp, file);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
const codexResult = (inspected) => result('codex', inspected.state, inspected.detail ? { detail: inspected.detail } : {});

function codexAppend(ctx, inspected) {
  const eol = eolOf(inspected.text);
  const separator = inspected.text === '' ? '' : inspected.text.endsWith('\n') ? eol : `${eol}${eol}`;
  const block = ['[mcp_servers.sdd]', 'command = "node"', `args = [${tomlString(ctx.machine.entry)}]`].join(eol);
  writeText(codexFile(ctx), `${inspected.text}${separator}${block}${eol}`);
}

function codexRepoint(ctx, inspected) {
  const { start, end } = inspected.range;
  const lines = inspected.lines.map((line, index) =>
    index > start && index < end && CODEX_ARGS_LINE.test(line) ? `args = [${tomlString(ctx.machine.entry)}]` : line,
  );
  writeText(codexFile(ctx), lines.join(eolOf(inspected.text)));
}

function codexRemove(ctx, inspected) {
  const { start, end } = inspected.range;
  const lines = inspected.lines;
  let lastKey = end - 1;
  while (lastKey > start && isBlankOrComment(lines[lastKey])) lastKey -= 1;
  const tail = lines.slice(lastKey + 1, end);
  const keepsTail = tail.some((line) => line.trim() !== '');
  const kept = [...lines.slice(0, start), ...(keepsTail ? tail : []), ...lines.slice(end)];
  writeText(codexFile(ctx), kept.join(eolOf(inspected.text)));
}

const codex = {
  id: 'codex',
  detect: (ctx) => existsSync(codexDir(ctx)),
  state(ctx) {
    const inspected = codexInspect(ctx);
    return codexResult(inspected.state === 'stale' ? { state: 'missing' } : inspected);
  },
  register(ctx) {
    const inspected = codexInspect(ctx);
    if (inspected.state === 'missing') codexAppend(ctx, inspected);
    else if (inspected.state === 'stale') codexRepoint(ctx, inspected);
    else return codexResult(inspected);
    return result('codex', 'registered', { changed: true });
  },
  unregister(ctx) {
    const inspected = codexInspect(ctx);
    if (inspected.state !== 'registered' && inspected.state !== 'stale') return codexResult(inspected);
    codexRemove(ctx, inspected);
    return result('codex', 'missing', { changed: true });
  },
};

export const USER_HARNESSES = [claude, gemini, antigravity, vscode, codex];

const guarded = (adapter, action, ctx) => {
  try {
    return adapter[action](ctx);
  } catch (error) {
    return result(adapter.id, 'broken', { detail: firstLine(error.message) });
  }
};

function present(adapter, ctx) {
  try {
    return adapter.detect(ctx);
  } catch {
    return false;
  }
}

function sweep(action, ctx) {
  return USER_HARNESSES.map((adapter) => (present(adapter, ctx) ? guarded(adapter, action, ctx) : result(adapter.id, 'absent')));
}

export const userStates = (ctx = makeContext()) => sweep('state', ctx);
export const registerUser = (ctx = makeContext()) => sweep('register', ctx);
export const unregisterUser = (ctx = makeContext()) => sweep('unregister', ctx);
