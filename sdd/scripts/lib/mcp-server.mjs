import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import {
  PROJECT_ARG,
  TOOL_PREFIX,
  buildArgv,
  readCatalog,
  toolNameOf,
  toolOf,
  validateArguments,
} from './mcp-catalog.mjs';
import { DEFAULT_TIMEOUT_SECONDS, kitScriptPath, runKitScript } from './mcp-exec.mjs';
import { INVALID_PARAMS, McpError } from './mcp-projects.mjs';
import { listResources, listTemplates, readResource } from './mcp-resources.mjs';
import { createOwnTools } from './mcp-tools.mjs';

export const SUPPORTED_PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
export const METHOD_NOT_FOUND = -32601;
export const TEXT_LIMIT = 50_000;
export const STDIN_CLOSE_GRACE_MS = 5_000;
const STRUCTURED_SINCE = '2025-06-18';
const LAST_BATCH_PROTOCOL = '2025-03-26';
const INVALID_REQUEST = -32600;
const PARSE_ERROR = -32700;
const INTERNAL_ERROR = -32603;
const MARKER_LINE = /^SDD-BIND\s.+$/m;
const SUMMARY_LIMIT = 400;
const SUMMARY_VALUE_LIMIT = 100;

export const SERVER_INSTRUCTIONS = [
  'SDD kit operations as typed tools (sdd_*): call sdd_status first; sdd_projects lists the known projects and every tool accepts "project" (absolute path or sdd/global.json name; optional when the session has a single project).',
  'Playbooks (which tool to call and when) are in the sdd-kit skill.',
].join('\n');

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const success = (id, result) => ({ jsonrpc: '2.0', id, result });
const failureOf = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
const readableId = (id) => (typeof id === 'string' || typeof id === 'number' ? id : null);
const idKey = (id) => `${typeof id}:${id}`;

export function capText(text, limit = TEXT_LIMIT) {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit)}\n[truncated: ${text.length - limit} more characters not shown]`;
}

const textResult = (text, structured, isError) => ({
  content: [{ type: 'text', text: capText(text) }],
  ...(structured === undefined ? {} : { structuredContent: structured }),
  isError,
});

export function negotiateProtocol(requested) {
  return SUPPORTED_PROTOCOLS.includes(requested) ? requested : SUPPORTED_PROTOCOLS[0];
}

function parseJsonObject(text) {
  try {
    const value = JSON.parse(text);
    return isPlainObject(value) ? value : null;
  } catch {
    return null;
  }
}

const headerOf = (run) => (run.exitCode === 2 ? '[exit 2: invalid arguments]\n' : `[exit ${run.exitCode}]\n`);

const oneLine = (value) => {
  const flat = String(value).replace(/\s+/g, ' ').trim();
  return flat.length > SUMMARY_VALUE_LIMIT ? `${flat.slice(0, SUMMARY_VALUE_LIMIT)}…` : flat;
};

function summaryEntries(object, prefix, depth) {
  return Object.entries(object).flatMap(([key, value]) => {
    if (key === 'marker' && prefix === '') return [];
    const name = `${prefix}${key}`;
    if (Array.isArray(value)) return [`${name}=[${value.length}]`];
    if (isPlainObject(value)) return depth > 0 ? summaryEntries(value, `${name}.`, depth - 1) : [];
    return value === null ? [] : [`${name}=${oneLine(value)}`];
  });
}

export function summarize(object) {
  const line = summaryEntries(object, '', 1).join(', ');
  const short = line.length > SUMMARY_LIMIT ? `${line.slice(0, SUMMARY_LIMIT)}…` : line;
  return `${short || 'done'} (full result in structuredContent)`;
}

function markerOf(command, parsed) {
  const marker = parsed?.marker;
  return command.binds && typeof marker === 'string' && MARKER_LINE.test(marker) ? marker.match(MARKER_LINE)[0] : null;
}

function structuredText(run, parsed, marker) {
  const failed = run.exitCode !== 0;
  const stderr = failed ? run.stderr.trim() : '';
  const lines = [summarize(parsed), stderr, marker ?? ''].filter(Boolean).join('\n');
  return failed ? `${headerOf(run)}${lines}` : lines;
}

function legacyText(run, parsed, marker) {
  const output = [run.stdout.trim(), run.stderr.trim()].filter(Boolean).join('\n');
  const body = marker && parsed ? `${output}\n${marker}` : output;
  return run.exitCode === 0 ? body : `${headerOf(run)}${body}`;
}

export function resultOfRun(command, run, { structured = true } = {}) {
  if (run.failure !== null) {
    const text = `Could not run ${command.script}: ${run.failure}`;
    return textResult(text, { exitCode: run.exitCode, failure: run.failure }, true);
  }
  const isError = run.exitCode !== 0;
  const parsed = command.output === 'json' ? parseJsonObject(run.stdout.trim()) : null;
  const marker = markerOf(command, parsed);
  if (parsed && structured) return textResult(structuredText(run, parsed, marker), { ...parsed, ...(marker ? { marker } : {}) }, isError);
  const text = legacyText(run, parsed, marker);
  if (parsed) return textResult(text, parsed, isError);
  return textResult(text, structured ? { exitCode: run.exitCode } : { exitCode: run.exitCode, output: text }, isError);
}

function invalidArguments(problems) {
  const text = `Invalid arguments:\n${problems.map((problem) => `- ${problem}`).join('\n')}`;
  return textResult(text, { error: 'invalid arguments', problems }, true);
}

const legacyCommand = (command) => ({ ...command, inline_flags: false });

function firstByName(commands) {
  const seen = new Map();
  for (const command of commands) if (!seen.has(command.name)) seen.set(command.name, command);
  return [...seen.values()];
}

function createCatalogs({ projects, serverRoot, log }) {
  const serverCatalog = serverRoot ? readCatalog(join(serverRoot, 'sdd', 'commands.json')) : { commands: [], problems: [], error: 'no project kit next to this server' };

  const catalogOf = (project) => {
    const own = project ? readCatalog(join(project.path, 'sdd', 'commands.json')) : null;
    if (own && own.error === null) {
      for (const problem of own.problems) log(`commands.json: ${problem}`);
      return own.commands;
    }
    return serverCatalog.commands.map(legacyCommand);
  };

  const unionOfKnown = () => firstByName([...projects.list().flatMap((info) => catalogOf(info)), ...serverCatalog.commands]);

  return { catalogOf, toolCommands: (project) => (project ? catalogOf(project) : unionOfKnown()) };
}

export function createMcpServer({ projects, serverRoot, version = '0.0.0', log = () => undefined }) {
  const catalogs = createCatalogs({ projects, serverRoot, log });
  const ownTools = createOwnTools({ projects });
  const inflight = new Map();
  let protocol = null;

  const usesStructured = () => (protocol ?? SUPPORTED_PROTOCOLS[0]) >= STRUCTURED_SINCE;
  const allowsBatch = () => protocol !== null && protocol <= LAST_BATCH_PROTOCOL;

  const toolsFor = (project) => [...catalogs.toolCommands(project).map(toolOf), ...ownTools.map(toolOf)];

  const callOwn = async (tool, args, signal) => {
    const problems = validateArguments(tool, args);
    if (problems.length > 0) return invalidArguments(problems);
    const project = tool.project === false ? null : projects.resolve(args[PROJECT_ARG]);
    const outcome = await tool.run(args, project, { signal });
    return textResult(outcome.text, outcome.structured, outcome.isError ?? false);
  };

  const callCatalog = async (command, args, project, signal) => {
    const problems = validateArguments(command, args);
    if (problems.length > 0) return invalidArguments(problems);
    if (!existsSync(kitScriptPath(project.path, command.script))) {
      const text = `${command.script} is not in ${project.name} (sdd/scripts/): its kit is older than this tool — run \`harness update sdd\` there.`;
      return textResult(text, { error: text }, true);
    }
    const run = await runKitScript(project.path, command.script, buildArgv(command, args), {
      timeoutSeconds: command.timeout_seconds ?? DEFAULT_TIMEOUT_SECONDS,
      signal,
    });
    return resultOfRun(command, run, { structured: usesStructured() });
  };

  const callTool = async (params, signal) => {
    const name = params?.name;
    if (typeof name !== 'string') throw new McpError(INVALID_PARAMS, 'tools/call needs a tool name');
    const args = params.arguments ?? {};
    const own = ownTools.find((tool) => toolNameOf(tool) === name);
    if (own) return callOwn(own, args, signal);
    const project = projects.resolve(isPlainObject(args) ? args[PROJECT_ARG] : undefined);
    const command = catalogs.catalogOf(project).find((item) => toolNameOf(item) === name);
    if (!command) throw new McpError(INVALID_PARAMS, `Unknown tool "${name}" in ${project.name} (${TOOL_PREFIX}* tools of its sdd/commands.json)`);
    return callCatalog(command, args, project, signal);
  };

  const initialize = (params) => {
    protocol = negotiateProtocol(params?.protocolVersion);
    return {
      protocolVersion: protocol,
      capabilities: { tools: { listChanged: false }, resources: {} },
      serverInfo: { name: 'sdd', version },
      instructions: SERVER_INSTRUCTIONS,
    };
  };

  const dispatch = async (method, params, signal) => {
    if (method === 'initialize') return initialize(params);
    if (method === 'ping') return {};
    if (method === 'tools/list') return { tools: toolsFor(projects.tryDefault()) };
    if (method === 'tools/call') return callTool(params, signal);
    if (method === 'resources/list') return { resources: listResources(projects.sessionRoots()) };
    if (method === 'resources/templates/list') return { resourceTemplates: listTemplates(projects.sessionRoots()) };
    if (method === 'resources/read') return { contents: readResource((name) => projects.resolve(name), params?.uri) };
    throw new McpError(METHOD_NOT_FOUND, `Method not found: ${method}`);
  };

  const cancel = (requestId) => {
    const entry = inflight.get(idKey(requestId));
    if (!entry) return;
    entry.cancelled = true;
    entry.controller.abort();
  };

  const notify = (message) => {
    if (message.method === 'notifications/cancelled') cancel(message.params?.requestId);
    return null;
  };

  const errorResponse = (id, method, error) => {
    if (error instanceof McpError) return failureOf(id, error.code, error.message);
    log(`internal error in ${method}: ${error?.stack ?? error}`);
    return failureOf(id, INTERNAL_ERROR, `Internal error: ${error?.message ?? error}`);
  };

  const request = async (message) => {
    const entry = { controller: new AbortController(), cancelled: false };
    const key = idKey(message.id);
    inflight.set(key, entry);
    try {
      const result = await dispatch(message.method, message.params, entry.controller.signal);
      return entry.cancelled ? null : success(message.id, result);
    } catch (error) {
      return entry.cancelled ? null : errorResponse(message.id, message.method, error);
    } finally {
      if (inflight.get(key) === entry) inflight.delete(key);
    }
  };

  const isResponse = (message) => 'result' in message || 'error' in message;

  const handle = async (message) => {
    if (!isPlainObject(message)) return failureOf(null, INVALID_REQUEST, 'Invalid Request');
    const id = readableId(message.id);
    if (message.jsonrpc !== '2.0') return failureOf(id, INVALID_REQUEST, 'Invalid Request: jsonrpc must be "2.0"');
    if (typeof message.method !== 'string') return isResponse(message) ? null : failureOf(id, INVALID_REQUEST, 'Invalid Request: no method');
    if (!('id' in message)) return notify(message);
    if (id === null) return failureOf(null, INVALID_REQUEST, 'Invalid Request: id must be a string or a number');
    return request(message);
  };

  const handleBatch = async (messages) => {
    if (!allowsBatch() || messages.length === 0) return failureOf(null, INVALID_REQUEST, 'Invalid Request');
    const responses = (await Promise.all(messages.map(handle))).filter((response) => response !== null);
    return responses.length > 0 ? responses : null;
  };

  const handleLine = async (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return failureOf(null, PARSE_ERROR, 'Parse error');
    }
    return Array.isArray(message) ? handleBatch(message) : handle(message);
  };

  const abortAll = () => {
    for (const entry of inflight.values()) entry.controller.abort();
  };

  return { handle, handleLine, toolsFor, abortAll };
}

export function serveStdio({ server, input, output, closeGraceMs = STDIN_CLOSE_GRACE_MS }) {
  const pending = new Set();
  const reader = createInterface({ input, crlfDelay: Infinity });
  let open = true;

  const shutdown = () => {
    open = false;
    server.abortAll();
    reader.close();
    input.destroy?.();
  };

  const write = (message) => {
    if (!open) return;
    try {
      output.write(`${JSON.stringify(message)}\n`);
    } catch {
      shutdown();
    }
  };

  output.on?.('error', shutdown);
  reader.on('line', (line) => {
    if (line.trim() === '') return;
    const work = server.handleLine(line).then((response) => {
      if (response !== null) write(response);
    });
    pending.add(work);
    work.finally(() => pending.delete(work));
  });
  const done = new Promise((resolve) => {
    reader.on('close', () => {
      const settled = Promise.allSettled([...pending]);
      const grace = setTimeout(server.abortAll, open ? closeGraceMs : 0);
      settled.then(() => {
        clearTimeout(grace);
        resolve();
      });
    });
  });
  return Object.assign(done, { shutdown });
}
