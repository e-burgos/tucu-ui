import { readFileSync } from 'node:fs';

export const TOOL_PREFIX = 'sdd_';
export const PROJECT_ARG = 'project';
const SCRIPT_RE = /^[a-z0-9-]+\.mjs$/;
const NAME_RE = /^[a-z][a-z0-9_]*$/;
const KINDS = new Set(['positional', 'flag', 'switch']);
const TYPES = new Set(['string', 'integer', 'number', 'boolean', 'array']);

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export const toolNameOf = (command) => `${TOOL_PREFIX}${command.name}`;
export const flagNameOf = (arg) => arg.flag ?? arg.name;

function entryProblem(command) {
  if (!isPlainObject(command)) return 'is not an object';
  if (!NAME_RE.test(command.name ?? '')) return 'has an invalid name';
  if (!SCRIPT_RE.test(command.script ?? '')) return `${command.name}: invalid script`;
  if (!['json', 'text'].includes(command.output)) return `${command.name}: invalid output`;
  if (!Array.isArray(command.args)) return `${command.name}: args is not an array`;
  const bad = command.args.find((arg) => !isPlainObject(arg) || !NAME_RE.test(arg.name ?? '') || !KINDS.has(arg.kind) || !TYPES.has(arg.type));
  return bad ? `${command.name}: invalid argument ${JSON.stringify(bad?.name ?? null)}` : null;
}

export function parseCatalog(text) {
  const doc = JSON.parse(String(text).replace(/^﻿/, ''));
  if (!isPlainObject(doc) || doc.version !== 1 || !Array.isArray(doc.commands)) {
    throw new Error('not a version 1 command catalog');
  }
  const problems = [];
  const commands = doc.commands.filter((command) => {
    const problem = entryProblem(command);
    if (problem) problems.push(problem);
    return problem === null;
  });
  return { commands, problems };
}

export function readCatalog(path) {
  try {
    return { ...parseCatalog(readFileSync(path, 'utf8')), error: null };
  } catch (error) {
    return { commands: [], problems: [], error: error.message };
  }
}

function valueSchema(source) {
  const schema = { type: source.type };
  for (const key of ['enum', 'pattern', 'maxLength', 'minimum', 'maximum']) {
    if (source[key] !== undefined) schema[key] = source[key];
  }
  if (source.items) schema.items = valueSchema(source.items);
  return schema;
}

function propertySchema(arg) {
  const note = pathNote(arg);
  return { ...valueSchema(arg), description: `${arg.description}${note}` };
}

function pathNote(arg) {
  const isPath = arg.format === 'path' || arg.items?.format === 'path';
  return isPath ? ' (repo-relative)' : '';
}

export function describeCommand(command) {
  const effect = command.writes ? ' Writes sdd/ registries or repo files.' : ' Read-only.';
  const shell = command.pnpm ? ` Equivalent to \`pnpm ${command.pnpm}\`.` : '';
  return `${command.description}${effect}${shell}`;
}

export function inputSchemaOf(command) {
  const properties = Object.fromEntries(command.args.map((arg) => [arg.name, propertySchema(arg)]));
  if (command.project !== false) {
    properties[PROJECT_ARG] = { type: 'string', description: 'Project path or name' };
  }
  const required = command.args.filter((arg) => arg.required).map((arg) => arg.name);
  return { type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false };
}

export function toolOf(command) {
  return {
    name: toolNameOf(command),
    description: describeCommand(command),
    inputSchema: inputSchemaOf(command),
    annotations: { readOnlyHint: !command.writes, destructiveHint: command.destructive === true, openWorldHint: false },
  };
}

const typeOk = {
  string: (value) => typeof value === 'string',
  integer: (value) => Number.isInteger(value),
  number: (value) => typeof value === 'number' && Number.isFinite(value),
  boolean: (value) => typeof value === 'boolean',
  array: (value) => Array.isArray(value),
};

const hasParentSegment = (value) => value.split(/[\\/]/).includes('..');
const isAbsolutePath = (value) => value.startsWith('/') || value.startsWith('\\') || /^[A-Za-z]:/.test(value);

function checkString(path, source, value, dashSafe) {
  if (!dashSafe && value.startsWith('-') && value !== '-') return [`${path}: must not start with "-"`];
  const problems = [];
  if (value.includes('\0')) problems.push(`${path}: must not contain a NUL byte`);
  if (source.maxLength !== undefined && value.length > source.maxLength) problems.push(`${path}: longer than ${source.maxLength} characters`);
  if (source.pattern !== undefined && !new RegExp(source.pattern).test(value)) problems.push(`${path}: does not match ${source.pattern}`);
  if (source.enum !== undefined && !source.enum.includes(value)) problems.push(`${path}: must be one of ${source.enum.join(', ')}`);
  if (source.format === 'path' && (hasParentSegment(value) || isAbsolutePath(value))) problems.push(`${path}: must be a repo-relative path without ".."`);
  return problems;
}

function checkNumber(path, source, value) {
  const problems = [];
  if (source.minimum !== undefined && value < source.minimum) problems.push(`${path}: must be >= ${source.minimum}`);
  if (source.maximum !== undefined && value > source.maximum) problems.push(`${path}: must be <= ${source.maximum}`);
  return problems;
}

export function checkValue(path, source, value, dashSafe = false) {
  if (!typeOk[source.type](value)) return [`${path}: must be ${source.type === 'integer' ? 'an integer' : `a ${source.type}`}`];
  if (source.type === 'string') return checkString(path, source, value, dashSafe);
  if (source.type === 'integer' || source.type === 'number') return checkNumber(path, source, value);
  if (source.type === 'array') return value.flatMap((item, index) => checkValue(`${path}[${index}]`, source.items ?? { type: 'string' }, item, dashSafe));
  return [];
}

export const usesInlineFlags = (command) => command.inline_flags === true;
const isDashSafe = (command, arg) => usesInlineFlags(command) && arg.kind === 'flag';

function positionalGaps(command, args) {
  const positionals = command.args.filter((arg) => arg.kind === 'positional');
  const problems = [];
  let missing = null;
  for (const arg of positionals) {
    const given = args[arg.name] !== undefined;
    if (!given && missing === null) missing = arg.name;
    if (given && missing !== null) problems.push(`${arg.name}: needs ${missing} to be given first`);
  }
  return problems;
}

export function validateArguments(command, args) {
  if (!isPlainObject(args)) return ['arguments must be an object'];
  const known = new Map(command.args.map((arg) => [arg.name, arg]));
  const problems = [];
  for (const key of Object.keys(args)) {
    if (key !== PROJECT_ARG && !known.has(key)) problems.push(`${key}: unknown argument`);
  }
  for (const arg of command.args) {
    const value = args[arg.name];
    if (value === undefined || value === null) {
      if (arg.required) problems.push(`${arg.name}: required`);
      continue;
    }
    problems.push(...checkValue(arg.name, arg, value, isDashSafe(command, arg)));
  }
  if (args[PROJECT_ARG] !== undefined) problems.push(...checkValue(PROJECT_ARG, { type: 'string', maxLength: 500 }, args[PROJECT_ARG]));
  return [...problems, ...positionalGaps(command, args)];
}

const spacedFlag = (flag, value) => [flag, value];
const inlineFlag = (flag, value) => [`${flag}=${value}`];

function flagTokens(arg, value, emit) {
  const flag = `--${flagNameOf(arg)}`;
  if (arg.kind === 'switch') return value === true ? [flag] : [];
  if (arg.type === 'array') {
    if (value.length === 0) return [];
    return arg.join === undefined ? value.flatMap((item) => emit(flag, String(item))) : emit(flag, value.join(arg.join));
  }
  return emit(flag, String(value));
}

function positionalTokens(arg, value) {
  return arg.type === 'array' ? value.map(String) : [String(value)];
}

export function buildArgv(command, args) {
  const given = (arg) => args[arg.name] !== undefined && args[arg.name] !== null;
  const positionals = command.args.filter((arg) => arg.kind === 'positional' && given(arg));
  const flags = command.args.filter((arg) => arg.kind !== 'positional' && given(arg));
  const emit = usesInlineFlags(command) ? inlineFlag : spacedFlag;
  return [
    ...(command.prefix ?? []),
    ...positionals.flatMap((arg) => positionalTokens(arg, args[arg.name])),
    ...(command.suffix ?? []),
    ...flags.flatMap((arg) => flagTokens(arg, args[arg.name], emit)),
    ...(command.output === 'json' ? ['--json'] : []),
  ];
}
