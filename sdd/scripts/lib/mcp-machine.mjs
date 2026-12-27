import { createHash, randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { canonicalJson } from './registry-format.mjs';

export const MACHINE_DIR_NAME = '.sdd-harness';
export const SERVER_ENTRY = 'sdd-mcp.mjs';
export const SERVER_META = 'server.json';
export const DECISIONS = ['accepted', 'declined'];

const LOCK_FILE = '.lock';
const LOCK_WAIT_MS = 180000;
const LOCK_STALE_MS = 300000;
const LOCK_POLL_MS = 25;
const STAGING_RE = /^server\.(?:tmp|old)(?:-(\d+)-[0-9a-f]+)?$/;
const heldLocks = new Set();

const IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

export const userHome = (env = process.env) => (env.SDD_USER_HOME ? resolve(env.SDD_USER_HOME) : homedir());

export const machineHome = (env = process.env) =>
  env.SDD_HARNESS_HOME ? resolve(env.SDD_HARNESS_HOME) : join(userHome(env), MACHINE_DIR_NAME);

export function machinePaths(home = machineHome()) {
  const mcpDir = join(home, 'mcp');
  const server = join(mcpDir, 'server');
  return {
    home,
    config: join(home, 'config.json'),
    projects: join(home, 'projects.json'),
    mcpDir,
    server,
    entry: join(server, SERVER_ENTRY),
    lock: join(home, LOCK_FILE),
  };
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));
  } catch {
    return null;
  }
}

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function writeAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
  try {
    writeFileSync(tmp, text, 'utf8');
    renameSync(tmp, path);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

function parseVersion(value) {
  const [core, ...pre] = String(value ?? '0').split('+')[0].split('-');
  const release = core.split('.').map((part) => Number.parseInt(part, 10) || 0);
  return { release, prerelease: pre.length ? pre.join('-').split('.') : [] };
}

const sign = (delta) => (delta === 0 ? 0 : delta < 0 ? -1 : 1);
const isNumeric = (part) => /^\d+$/.test(part);

function compareIdentifiers(left, right) {
  if (isNumeric(left) && isNumeric(right)) return sign(Number(left) - Number(right));
  if (isNumeric(left) !== isNumeric(right)) return isNumeric(left) ? -1 : 1;
  return left === right ? 0 : left < right ? -1 : 1;
}

function comparePrerelease(left, right) {
  if (left.length === 0 || right.length === 0) return sign(right.length - left.length);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const order = compareIdentifiers(left[index], right[index]);
    if (order !== 0) return order;
  }
  return sign(left.length - right.length);
}

export function compareVersions(a, b) {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  for (let index = 0; index < Math.max(left.release.length, right.release.length, 3); index += 1) {
    const order = sign((left.release[index] ?? 0) - (right.release[index] ?? 0));
    if (order !== 0) return order;
  }
  return comparePrerelease(left.prerelease, right.prerelease);
}

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function createLockFile(file, token) {
  const draft = `${file}.${token}`;
  writeFileSync(draft, token, 'utf8');
  try {
    linkSync(draft, file);
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    return createLockFileExclusive(file, token);
  } finally {
    rmSync(draft, { force: true });
  }
}

function createLockFileExclusive(file, token) {
  try {
    writeFileSync(file, token, { encoding: 'utf8', flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

function lockIsStale(file) {
  try {
    const owner = Number.parseInt(readFileSync(file, 'utf8'), 10);
    const age = Date.now() - statSync(file).mtimeMs;
    return age > LOCK_STALE_MS || (Number.isInteger(owner) && !processAlive(owner));
  } catch {
    return false;
  }
}

function discardLock(file) {
  const parked = `${file}.stale-${process.pid}-${randomBytes(4).toString('hex')}`;
  try {
    renameSync(file, parked);
    rmSync(parked, { force: true });
  } catch {
    return;
  }
}

function acquireLock(file, token) {
  mkdirSync(dirname(file), { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MS;
  while (!createLockFile(file, token)) {
    if (lockIsStale(file)) discardLock(file);
    else if (Date.now() > deadline) throw new Error(`${file} is held by another sdd install — try again, or delete it if none is running`);
    else pause(LOCK_POLL_MS);
  }
}

function releaseLock(file, token) {
  try {
    if (readFileSync(file, 'utf8') === token) rmSync(file, { force: true });
  } catch {
    return;
  }
}

export function withMachineLock(home, action) {
  const file = machinePaths(home).lock;
  if (heldLocks.has(file)) return action();
  const token = `${process.pid}-${randomBytes(6).toString('hex')}`;
  acquireLock(file, token);
  heldLocks.add(file);
  try {
    return action();
  } finally {
    heldLocks.delete(file);
    releaseLock(file, token);
  }
}

export function readMachineConfig(home = machineHome()) {
  const doc = readJson(machinePaths(home).config);
  const config = isPlainObject(doc) ? doc : {};
  return {
    doc: config,
    decision: DECISIONS.includes(config.user_registration) ? config.user_registration : null,
    decided_at: typeof config.decided_at === 'string' ? config.decided_at : null,
    server_version: typeof config.server_version === 'string' ? config.server_version : null,
  };
}

export function writeMachineConfig(home, patch) {
  withMachineLock(home, () => writeMachineConfigLocked(home, patch));
}

function writeMachineConfigLocked(home, patch) {
  const next = { ...readMachineConfig(home).doc };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  if (!Object.hasOwn(next, 'user_registration')) next.user_registration = null;
  writeAtomic(machinePaths(home).config, canonicalJson(next));
}

export function setDecision(home, decision) {
  if (!DECISIONS.includes(decision)) throw new Error(`decision must be one of ${DECISIONS.join(', ')}`);
  writeMachineConfig(home, { user_registration: decision, decided_at: new Date().toISOString() });
}

export function serverFiles(scriptsDir) {
  const root = resolve(scriptsDir);
  const found = new Set([join(root, SERVER_ENTRY)]);
  const queue = [join(root, SERVER_ENTRY)];
  while (queue.length > 0) {
    const file = queue.pop();
    let source = '';
    try {
      source = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const match of source.matchAll(IMPORT_RE)) {
      const target = resolve(dirname(file), match[1]);
      if (relative(root, target).startsWith('..') || found.has(target) || !existsSync(target)) continue;
      found.add(target);
      queue.push(target);
    }
  }
  return [...found].map((file) => relative(root, file)).sort();
}

export function sourceKitVersion(scriptsDir, fallback = null) {
  const kit = readJson(join(scriptsDir, '..', 'kit.json'));
  if (typeof kit?.kit_version === 'string') return kit.kit_version;
  return fallback;
}

export function installedServer(home = machineHome()) {
  const paths = machinePaths(home);
  const installed = existsSync(paths.entry);
  const meta = readJson(join(paths.server, SERVER_META));
  const version = typeof meta?.kit_version === 'string' ? meta.kit_version : readMachineConfig(home).server_version;
  return { installed, version: installed ? version : null, entry: paths.entry };
}

export function installServer(fromScriptsDir, { home = machineHome(), kitVersion = null } = {}) {
  return withMachineLock(home, () => installServerLocked(fromScriptsDir, home, kitVersion));
}

function installServerLocked(fromScriptsDir, home, kitVersion) {
  const paths = machinePaths(home);
  const version = sourceKitVersion(fromScriptsDir, kitVersion) ?? '0.0.0';
  const files = serverFiles(fromScriptsDir);
  const current = installedServer(home);
  const order = current.installed ? compareVersions(version, current.version ?? '0.0.0') : 1;
  if (order < 0 || (order === 0 && isCompleteCopy(fromScriptsDir, files, paths.server))) {
    return { action: 'kept', version: current.version ?? version };
  }
  sweepStaging(paths.mcpDir);
  swapIn(paths, stageServer(fromScriptsDir, files, version, paths.mcpDir));
  writeMachineConfig(home, { server_version: version });
  return { action: installAction(current.installed, order), version };
}

const installAction = (installed, order) => (!installed ? 'installed' : order === 0 ? 'repaired' : 'upgraded');

function fileHash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function isCompleteCopy(fromScriptsDir, files, serverDir) {
  try {
    return files.every((file) => fileHash(join(fromScriptsDir, file)) === fileHash(join(serverDir, file)));
  } catch {
    return false;
  }
}

const stagingDir = (mcpDir, kind) => join(mcpDir, `server.${kind}-${process.pid}-${randomBytes(4).toString('hex')}`);

const isAbandoned = (pid) => !pid || Number(pid) === process.pid || !processAlive(Number(pid));

function sweepStaging(mcpDir) {
  let names = [];
  try {
    names = readdirSync(mcpDir);
  } catch {
    return;
  }
  for (const name of names) {
    const match = STAGING_RE.exec(name);
    if (match && isAbandoned(match[1])) rmSync(join(mcpDir, name), { recursive: true, force: true });
  }
}

function stageServer(fromScriptsDir, files, version, mcpDir) {
  const staging = stagingDir(mcpDir, 'tmp');
  try {
    for (const file of files) {
      const target = join(staging, file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(fromScriptsDir, file), target);
    }
    writeFileSync(join(staging, SERVER_META), canonicalJson({ kit_version: version }), 'utf8');
    return staging;
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}

function swapIn(paths, staging) {
  const retired = stagingDir(paths.mcpDir, 'old');
  const existed = existsSync(paths.server);
  try {
    if (existed) renameSync(paths.server, retired);
    try {
      renameSync(staging, paths.server);
    } catch (error) {
      if (existed) renameSync(retired, paths.server);
      throw error;
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  rmSync(retired, { recursive: true, force: true });
}

export function removeServer(home = machineHome()) {
  return withMachineLock(home, () => {
    const paths = machinePaths(home);
    const existed = existsSync(paths.mcpDir);
    rmSync(paths.mcpDir, { recursive: true, force: true });
    if (existsSync(paths.config)) writeMachineConfig(home, { server_version: undefined });
    return existed;
  });
}

function normalizeEntry(entry) {
  if (typeof entry === 'string') return { path: entry };
  if (!isPlainObject(entry)) return null;
  const path = typeof entry.path === 'string' ? entry.path : entry.root;
  return typeof path === 'string' ? { ...entry, path } : null;
}

function readProjects(home) {
  const doc = readJson(machinePaths(home).projects);
  const list = Array.isArray(doc) ? doc : Array.isArray(doc?.projects) ? doc.projects : [];
  return list.map(normalizeEntry).filter((entry) => entry !== null);
}

export function knownProjects(home = machineHome()) {
  return readProjects(home).filter((entry) => isAbsolute(entry.path) && existsSync(join(entry.path, 'sdd', 'global.json')));
}

export function recordProject(repo, { home = machineHome(), now = new Date() } = {}) {
  let root;
  try {
    root = realpathSync(repo);
  } catch {
    return null;
  }
  const global = readJson(join(root, 'sdd', 'global.json'));
  const kit = readJson(join(root, 'sdd', 'kit.json'));
  if (!isPlainObject(global) || typeof kit?.kit_version !== 'string') return null;
  const entry = {
    name: typeof global.project === 'string' && global.project ? global.project : basename(root),
    path: root,
    kit_version: kit.kit_version,
    last_seen: now.toISOString(),
  };
  return withMachineLock(home, () => {
    const others = readProjects(home).filter((item) => item.path !== root && isAbsolute(item.path) && existsSync(item.path));
    writeAtomic(machinePaths(home).projects, canonicalJson({ projects: [...others, entry] }));
    return entry;
  });
}
