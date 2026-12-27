import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { knownProjects, machineHome } from './mcp-machine.mjs';

export const INVALID_PARAMS = -32602;

export class McpError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));
  } catch {
    return null;
  }
}

function canonical(path) {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

export const isProjectRoot = (dir) => existsSync(join(dir, 'sdd', 'global.json')) && existsSync(join(dir, 'sdd', 'scripts'));

export function findProjectUp(start) {
  let current = canonical(start);
  for (;;) {
    if (isProjectRoot(current)) return current;
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

export function projectInfo(root) {
  const global = readJson(join(root, 'sdd', 'global.json'));
  const kit = readJson(join(root, 'sdd', 'kit.json'));
  return {
    name: typeof global?.project === 'string' && global.project ? global.project : basename(root),
    path: root,
    kit_version: typeof kit?.kit_version === 'string' ? kit.kit_version : null,
  };
}

function machineRoots(machine) {
  return knownProjects(machine)
    .map((entry) => entry.path)
    .filter(isProjectRoot)
    .map(canonical);
}

const unique = (roots) => [...new Set(roots)];

function describeKnown(infos) {
  return infos.length === 0 ? 'none' : infos.map((info) => `${info.name} (${info.path})`).join('; ');
}

function readText(path) {
  try {
    return readFileSync(path, 'utf8').trim();
  } catch {
    return null;
  }
}

function findGitEntry(start) {
  let current = start;
  for (;;) {
    const entry = join(current, '.git');
    if (existsSync(entry)) return { top: current, entry };
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

function linkedCommonDir(top, entry) {
  const pointer = /^gitdir:\s*(.+)$/m.exec(readText(entry) ?? '');
  if (!pointer) return null;
  const gitDir = canonical(resolve(top, pointer[1].trim()));
  const backlink = readText(join(gitDir, 'gitdir'));
  if (backlink === null || canonical(resolve(gitDir, backlink)) !== canonical(entry)) return null;
  const common = readText(join(gitDir, 'commondir'));
  return common === null ? null : canonical(resolve(gitDir, common));
}

function gitAnchorOf(root) {
  const found = findGitEntry(root);
  if (found === null) return null;
  const isDirectory = statSync(found.entry).isDirectory();
  const common = isDirectory ? canonical(found.entry) : linkedCommonDir(found.top, found.entry);
  return common === null ? null : { common, offset: relative(found.top, root) };
}

function isWorktreeOf(root, knownRoot) {
  const candidate = gitAnchorOf(root);
  const reference = candidate === null ? null : gitAnchorOf(knownRoot);
  return reference !== null && candidate.common === reference.common && candidate.offset === reference.offset;
}

export function isKnownRoot(root, knownRoots) {
  return knownRoots.includes(root) || knownRoots.some((knownRoot) => isWorktreeOf(root, knownRoot));
}

export function createProjectResolver({ env = process.env, cwd = process.cwd(), serverRoot = null, machine = machineHome(env) } = {}) {
  const sessionRoots = () =>
    unique(
      [env.CLAUDE_PROJECT_DIR, env.GEMINI_PROJECT_DIR, cwd, serverRoot]
        .filter((dir) => typeof dir === 'string' && dir !== '')
        .map((dir) => findProjectUp(dir))
        .filter((root) => root !== null),
    );

  const known = () => {
    const session = sessionRoots();
    const registered = machineRoots(machine).filter((root) => !session.includes(root));
    return [
      ...session.map((root) => ({ ...projectInfo(root), source: 'session' })),
      ...registered.map((root) => ({ ...projectInfo(root), source: 'machine' })),
    ];
  };

  const fromPath = (path) => {
    const root = findProjectUp(path);
    const infos = known();
    if (root === null) throw new McpError(INVALID_PARAMS, `"${path}" is not inside an SDD project (no sdd/global.json and sdd/scripts/). Known projects: ${describeKnown(infos)}.`);
    if (!isKnownRoot(root, infos.map((info) => info.path))) {
      throw new McpError(INVALID_PARAMS, `"${path}" is not a known SDD project: only the session projects, their git worktrees and the machine registry are allowed. Known projects: ${describeKnown(infos)}.`);
    }
    return projectInfo(root);
  };

  const fromName = (name) => {
    const matches = known().filter((info) => info.name === name);
    if (matches.length === 1) return projectInfo(matches[0].path);
    const reason = matches.length === 0 ? `No known project is named "${name}"` : `Several projects are named "${name}"`;
    throw new McpError(INVALID_PARAMS, `${reason}. Known projects: ${describeKnown(known())}. Pass the absolute path as "project".`);
  };

  const sessionDefault = () => {
    const session = sessionRoots();
    if (session.length === 1) return projectInfo(session[0]);
    const reason = session.length === 0 ? 'No SDD project found for this session' : 'This session sees several SDD projects';
    throw new McpError(INVALID_PARAMS, `${reason}. Pass "project" (absolute path or name). Known projects: ${describeKnown(known())}.`);
  };

  return {
    list: known,
    sessionRoots,
    resolve: (project) => {
      if (project === undefined || project === null || project === '') return sessionDefault();
      return isAbsolute(project) ? fromPath(project) : fromName(project);
    },
    tryDefault: () => {
      const session = sessionRoots();
      return session.length === 1 ? projectInfo(session[0]) : null;
    },
  };
}
