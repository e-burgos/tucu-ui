import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runKitScript } from './mcp-exec.mjs';
import { buildStatus } from './mcp-status.mjs';

const SPEC_PATTERN = '^[a-z0-9][a-z0-9-]*$';
const UNIT_PATTERN = '^(B-\\d{2}|TASK(-[A-Z]+)?(-\\d+)+(,TASK(-[A-Z]+)?(-\\d+)+)*)$';
const CYCLE_DIR = /^cycle-\d{2}$/;

const argument = (name, description, extra = {}) => ({ name, kind: 'flag', type: 'string', description, ...extra });

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));
  } catch {
    return null;
  }
}

function openCycleOf(root, spec) {
  const specs = readJson(join(root, 'sdd', 'specs', 'index.json'))?.specs ?? [];
  const entry = specs.find((item) => item.id === spec) ?? specs.find((item) => item.slug === spec);
  const dir = entry ? join(root, entry.folder, 'cycles') : null;
  if (dir === null || !existsSync(dir)) return null;
  const open = readdirSync(dir).filter((cycle) => CYCLE_DIR.test(cycle) && readJson(join(dir, cycle, 'cycle.json'))?.status === 'in-progress');
  return open.length === 1 ? open[0] : null;
}

function failure(text) {
  return { text, structured: { error: text }, isError: true };
}

async function contextOf(args, project, { signal } = {}) {
  const cycle = args.cycle ?? openCycleOf(project.path, args.spec);
  if (cycle === null) return failure(`${args.spec} has no single open cycle: pass "cycle" (cycle-XX)`);
  const argv = [args.spec, cycle, args.role, ...(args.unit ? [args.unit] : []), ...(args.app ? ['--app', args.app] : []), '--stdout'];
  const run = await runKitScript(project.path, 'sdd-pack.mjs', argv, { signal });
  if (run.failure) return failure(`could not run sdd-pack.mjs: ${run.failure}`);
  if (run.exitCode !== 0) return failure(`[exit ${run.exitCode}]\n${`${run.stdout}${run.stderr}`.trim()}`);
  const text = run.stdout;
  const stats = { role: args.role, spec: args.spec, cycle, unit: args.unit ?? null, bytes: Buffer.byteLength(text), lines: text.split('\n').length };
  return { text, structured: stats, isError: false };
}

function projectsOf(projects) {
  const list = projects.list();
  const text = list.length === 0 ? 'No SDD project known.' : list.map((info) => `${info.name} · ${info.path} · kit ${info.kit_version ?? 'unknown'} · ${info.source}`).join('\n');
  return { text, structured: { projects: list }, isError: false };
}

export function createOwnTools({ projects }) {
  return [
    {
      name: 'projects',
      description: 'Lists the SDD projects this server knows: the session ones (cwd, CLAUDE_PROJECT_DIR, GEMINI_PROJECT_DIR) and the machine registry (~/.sdd-harness/projects.json).',
      writes: false,
      project: false,
      args: [],
      run: async () => projectsOf(projects),
    },
    {
      name: 'status',
      description: 'Short state of a project: kit version, profile, open cycles and fixes (every worktree), reservations and health lines. Does not run the full validation.',
      writes: false,
      args: [],
      run: async (_args, project, options) => buildStatus(project.path, options),
    },
    {
      name: 'context',
      description: 'Minimal context pack of a role for a unit of a cycle (what pnpm sdd:pack prints), so the agent does not read the whole cycle.',
      writes: false,
      args: [
        argument('role', 'role of sdd/packs.json (implementor-back, reviewer…)', { required: true, pattern: '^[a-z][a-z-]*$', maxLength: 40 }),
        argument('spec', 'spec id or slug', { required: true, pattern: SPEC_PATTERN, maxLength: 120 }),
        argument('cycle', 'cycle id; defaults to the single open cycle of the spec', { pattern: '^cycle-\\d{2}$' }),
        argument('unit', 'block (B-NN) or tasks (TASK-NNN[,TASK-NNN])', { pattern: UNIT_PATTERN, maxLength: 200 }),
        argument('app', 'app id when the cycle has several', { pattern: '^(apps|libs|tools)/[a-z][a-z0-9-]*$', maxLength: 80 }),
      ],
      run: contextOf,
    },
  ];
}
