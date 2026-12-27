import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { canonicalJson } from './registry-format.mjs';
import { detectFormat, lockFileFor, serializeTasks, withFileLock } from './task-registry.mjs';

export function readRegistry(path, fallback) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { doc: fallback(), format: null };
    return { error: error.message };
  }
  try {
    return { doc: JSON.parse(text.replace(/^﻿/, '')), format: detectFormat(text) };
  } catch (error) {
    return { error: `it cannot be parsed (${error.message})` };
  }
}

export function writeRegistry(path, doc, format) {
  writeFileSync(path, format ? serializeTasks(doc, format) : canonicalJson(doc), 'utf8');
}

function gitOutput(cwd, args) {
  const run = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  return run.status === 0 ? run.stdout.trim() || null : null;
}

export function gitCommonDir(cwd) {
  const absolute = gitOutput(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (absolute) return absolute;
  const top = gitOutput(cwd, ['rev-parse', '--show-toplevel']);
  const relative = top && gitOutput(top, ['rev-parse', '--git-common-dir']);
  return relative ? resolve(top, relative) : null;
}

export function registryLockFile(repo, name, registryFile) {
  const common = gitCommonDir(repo);
  return common ? join(common, `sdd-${name}.lock`) : lockFileFor(registryFile);
}

export async function withRegistryLock(lockFile, work) {
  try {
    return await withFileLock(lockFile, work);
  } catch (error) {
    if (!String(error?.message).startsWith('could not take the lock')) throw error;
    throw new Error(`could not take the lock ${lockFile}: another sdd:fix or sdd:reserve is running or left it behind; remove it if none is running`);
  }
}
