import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runGit, runKitScript } from './mcp-exec.mjs';
import { projectInfo } from './mcp-projects.mjs';

const CLOSED_SPEC = new Set(['completed', 'cancelled']);
const OPEN_FIX = new Set(['pending', 'in-progress']);
const CYCLE_DIR = /^cycle-\d{2}$/;
const LINES_CAP = 40;
const LIST_CAP = 8;
const STATUS_TIMEOUT_SECONDS = 20;

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));
  } catch {
    return null;
  }
}

async function worktreesOf(root, signal) {
  const run = await runGit(root, ['worktree', 'list', '--porcelain'], { timeoutSeconds: STATUS_TIMEOUT_SECONDS, signal });
  if (run.exitCode !== 0) return [root];
  const trees = run.stdout
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => resolve(line.slice('worktree '.length).trim()));
  const withKit = trees.filter((tree) => existsSync(join(tree, 'sdd', 'specs', 'index.json')));
  return withKit.length > 0 ? withKit : [root];
}

function tasksProgress(file) {
  const tasks = readJson(file)?.tasks;
  if (!Array.isArray(tasks)) return null;
  const finished = tasks.filter((task) => task.status === 'done' || task.status === 'skipped').length;
  return `${finished}/${tasks.length}`;
}

function openCyclesOf(tree) {
  const specs = readJson(join(tree, 'sdd', 'specs', 'index.json'))?.specs ?? [];
  return specs
    .filter((spec) => !CLOSED_SPEC.has(spec.status))
    .flatMap((spec) => {
      const dir = join(tree, spec.folder, 'cycles');
      if (!existsSync(dir)) return [];
      return readdirSync(dir)
        .filter((entry) => CYCLE_DIR.test(entry))
        .sort()
        .flatMap((cycle) => {
          const doc = readJson(join(dir, cycle, 'cycle.json'));
          if (doc?.status !== 'in-progress') return [];
          return [{ spec: spec.id, cycle, flow: doc.flow ?? 'full', tasks: tasksProgress(join(dir, cycle, 'tasks.json')), worktree: tree }];
        });
    });
}

function openFixesOf(tree) {
  return (readJson(join(tree, 'sdd', 'fixes.json'))?.fixes ?? [])
    .filter((fix) => OPEN_FIX.has(fix.status))
    .map((fix) => ({ id: fix.id, type: fix.type ?? null, status: fix.status, worktree: tree }));
}

function reservationsOf(root) {
  const list = readJson(join(root, 'sdd', 'reservations.json'))?.reservations;
  return Array.isArray(list) ? list.map((item) => ({ spec: item.spec, app: item.app })) : [];
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function formatHealth(root, signal) {
  const run = await runKitScript(root, 'sdd-format.mjs', ['--check', '--json'], { timeoutSeconds: STATUS_TIMEOUT_SECONDS, signal });
  const doc = parseJson(run.stdout);
  if (!doc) return 'could not check';
  const pending = (doc.out_of_format?.length ?? 0) + (doc.unparseable?.length ?? 0);
  return pending === 0 ? 'ok' : `${pending} registry file(s) out of format (sdd_format)`;
}

async function driversHealth(root, signal) {
  const run = await runKitScript(root, 'sdd-merge.mjs', ['status', '--json'], { timeoutSeconds: STATUS_TIMEOUT_SECONDS, signal });
  return describeDrivers(parseJson(run.stdout));
}

export function describeDrivers(doc) {
  if (!doc) return 'could not check';
  if (doc.repository === false) return 'not a git repository';
  const problems = [...driverProblems(doc), ...(doc.node === false ? ['node not in the PATH git runs (text merge fallback)'] : [])];
  if (doc.attributes === false) problems.push('sdd/.gitattributes missing');
  return problems.length === 0 ? 'ok' : problems.join('; ');
}

function driverStatesOf(doc) {
  if (doc.states && typeof doc.states === 'object') return Object.entries(doc.states);
  return Object.entries(doc.drivers ?? {}).map(([name, on]) => [name, on ? 'ok' : 'missing']);
}

function driverProblems(doc) {
  const byState = new Map();
  for (const [name, state] of driverStatesOf(doc)) {
    if (state === 'ok') continue;
    byState.set(state, [...(byState.get(state) ?? []), name]);
  }
  return [...byState].map(([state, names]) => `${state === 'missing' ? 'not registered' : state} ${names.join(', ')} (sdd_merge_drivers_install)`);
}

const capped = (items, render) => {
  const shown = items.slice(0, LIST_CAP).map(render);
  return items.length > LIST_CAP ? [...shown, `  +${items.length - LIST_CAP} more`] : shown;
};

function renderLines(status) {
  const lines = [
    `project: ${status.project.name} (${status.project.path})`,
    `kit: ${status.project.kit_version ?? 'unknown'} · profile: ${status.profile ?? 'unknown'} · worktrees: ${status.worktrees.length}`,
    `open cycles: ${status.cycles.length}`,
    ...capped(status.cycles, (cycle) => `  ${cycle.spec} ${cycle.cycle} · ${cycle.flow} · tasks ${cycle.tasks ?? '?'} · ${cycle.worktree}`),
    `open fixes: ${status.fixes.length}`,
    ...capped(status.fixes, (fix) => `  ${fix.id} · ${fix.type ?? '?'} · ${fix.status} · ${fix.worktree}`),
    `reservations: ${status.reservations.length}${status.reservations.length ? ` (${[...new Set(status.reservations.map((item) => item.spec))].join(', ')})` : ''}`,
    `health: validate ${status.health.validate} (call sdd_validate) · format ${status.health.format}`,
    `health: merge drivers ${status.health.drivers}`,
  ];
  return lines.slice(0, LINES_CAP);
}

export async function buildStatus(root, { signal } = {}) {
  const worktrees = await worktreesOf(root, signal);
  const [format, drivers] = await Promise.all([formatHealth(root, signal), driversHealth(root, signal)]);
  const global = readJson(join(root, 'sdd', 'global.json'));
  const status = {
    project: projectInfo(root),
    profile: global?.profile ?? null,
    worktrees,
    cycles: worktrees.flatMap(openCyclesOf),
    fixes: worktrees.flatMap(openFixesOf),
    reservations: reservationsOf(root),
    health: { validate: 'not run', format, drivers },
  };
  return { structured: status, text: renderLines(status).join('\n') };
}
