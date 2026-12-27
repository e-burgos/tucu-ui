#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  SDD_MCP_SERVER_NAME,
  applyRegistration,
  readToolsDocument,
  registrationStates,
  sddMcpEnabled,
} from './lib/mcp-register.mjs';
import {
  DECISIONS,
  installServer,
  installedServer,
  knownProjects,
  machineHome,
  machinePaths,
  readMachineConfig,
  recordProject,
  removeServer,
  setDecision,
  withMachineLock,
} from './lib/mcp-machine.mjs';
import { makeContext, registerUser, unregisterUser, userStates } from './lib/mcp-user-harness.mjs';

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SCRIPTS_DIR, '..', '..');
const SERVER = join(ROOT, 'sdd', 'scripts', 'sdd-mcp.mjs');
const TOOLS_FILE = join(ROOT, 'sdd', 'tools.json');
const PROBE_TIMEOUT_MS = 5000;

const USAGE = `Usage: pnpm sdd:mcp [--project] [--repair] [--quiet]
       pnpm sdd:mcp --status [--machine] [--json]
       pnpm sdd:mcp --enable | --disable
       pnpm sdd:mcp --install | --uninstall | --decision accepted|declined

  Registers (or removes) the "sdd" MCP server of the kit in this repo: .mcp.json (Claude Code),
  .vscode/mcp.json (Copilot), .gemini/settings.json (Gemini CLI) and .agents/mcp_config.json (Antigravity),
  all with \`node sdd/scripts/sdd-mcp.mjs\`. Idempotent; other entries and an own "sdd" entry are never touched.
  The switch is sdd/tools.json -> sdd_mcp.enabled (missing means on).

  The machine install makes the kit available from any folder: it copies the server to
  ~/.sdd-harness/mcp/server/ (SDD_HARNESS_HOME overrides the folder) and registers "sdd" at user level in
  Claude Code (claude mcp add --scope user), Gemini CLI (~/.gemini/settings.json), Antigravity
  (~/.gemini/config/mcp_config.json), VS Code
  (user mcp.json) and Codex CLI (~/.codex/config.toml) - only in the ones present (SDD_USER_HOME overrides ~).

  --project   register or remove according to the switch (default; what setup:agents runs, never fails)
  --repair    after --project: with the machine decision "accepted", copy a newer server, re-register where it
              is missing and record this project in ~/.sdd-harness/projects.json; otherwise do nothing
  --install   decision accepted + copy the server + register at user level + record this project
  --uninstall decision declined + remove the user-level entries and the copied server
  --decision  store the machine decision (accepted | declined) without installing anything
  --status    switch, registration per file, machine install, user-level registration per harness and a
              real initialize against the servers (5 s)
  --machine   with --status: only the machine and user parts (no repo needed)
  --enable    sdd_mcp.enabled = true, then register
  --disable   sdd_mcp.enabled = false, then remove the entries
  --quiet     print nothing unless something changed or cannot be done
  --json      structured output for --status
  --kit-version <x>  kit version to record for a server copied from a folder without sdd/kit.json

Exits 0 ok; --status exits 1 when the server that should answer does not; 2 on a usage error.`;

const SWITCHES = new Set([
  '--project', '--status', '--enable', '--disable', '--quiet', '--json', '--help',
  '--install', '--uninstall', '--repair', '--machine',
]);
const VALUE_FLAGS = new Set(['--decision', '--kit-version']);

function parseArguments(argv) {
  const flags = new Set();
  const values = {};
  let unknown = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (SWITCHES.has(arg)) flags.add(arg);
    else if (VALUE_FLAGS.has(arg) && index + 1 < argv.length) {
      values[arg] = argv[index + 1];
      index += 1;
    } else unknown ??= arg;
  }
  return { flags, values, unknown };
}

const { flags, values, unknown } = parseArguments(process.argv.slice(2));
const args = [...flags];
const has = (flag) => flags.has(flag);
const say = (line) => process.stdout.write(`${line}\n`);
const warnLine = (line) => process.stderr.write(`[sdd-mcp-setup] ${line}\n`);

function probeServer(entry, cwd) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [entry], { cwd, stdio: ['pipe', 'pipe', 'ignore'] });
    const replies = new Map();
    const finish = (result) => {
      clearTimeout(timer);
      child.kill();
      done(result);
    };
    const timer = setTimeout(() => finish({ ok: false, error: `no answer in ${PROBE_TIMEOUT_MS / 1000} s` }), PROBE_TIMEOUT_MS);
    child.on('error', (error) => finish({ ok: false, error: error.message }));
    child.on('exit', () => finish({ ok: false, error: 'the server exited before answering' }));
    createInterface({ input: child.stdout }).on('line', (line) => {
      try {
        const message = JSON.parse(line);
        replies.set(message.id, message);
      } catch {
        return;
      }
      if (!replies.has(1) || !replies.has(2)) return;
      const init = replies.get(1).result;
      const tools = replies.get(2).result?.tools;
      finish({ ok: Boolean(init), protocolVersion: init?.protocolVersion, name: init?.serverInfo?.name, version: init?.serverInfo?.version, tools: tools?.length ?? 0 });
    });
    const send = (message) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
    send({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'sdd-mcp-setup', version: '1' } } });
    send({ method: 'notifications/initialized' });
    send({ id: 2, method: 'tools/list' });
  });
}

function writeSwitch(enabled) {
  const { state, doc } = readToolsDocument(ROOT);
  if (state === 'broken') throw new Error('sdd/tools.json is not valid JSON — fix it first');
  const next = { ...(doc ?? { rtk: { enabled: true } }), sdd_mcp: { ...(doc?.sdd_mcp ?? {}), enabled } };
  writeFileSync(TOOLS_FILE, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
}

function reportOutcomes(outcomes, quiet) {
  for (const [file, { outcome, reason }] of Object.entries(outcomes)) {
    if (outcome === 'broken') warnLine(`${file} is not valid JSON (${reason}) — left as is; add the "${SDD_MCP_SERVER_NAME}" entry by hand`);
    else if (outcome === 'custom') warnLine(`${file} has your own "${SDD_MCP_SERVER_NAME}" entry — kept as is`);
    else if (outcome === 'invalid-container') warnLine(`${file} has a servers section that is not an object — left as is`);
    else if (!quiet || ['created', 'updated', 'removed'].includes(outcome)) say(`mcp ${file}: ${outcome}`);
  }
}

function runProject(quiet) {
  const { state, doc } = readToolsDocument(ROOT);
  if (state === 'broken') warnLine('sdd/tools.json is not valid JSON — using the default (on)');
  reportOutcomes(applyRegistration(ROOT, sddMcpEnabled(doc)), quiet);
}

const PROJECT_ROOT_FILES = ['global.json', 'kit.json'];
const isInstalledKit = () => PROJECT_ROOT_FILES.every((file) => existsSync(join(ROOT, 'sdd', file)));

function reportUser(results, quiet) {
  for (const { harness, state, detail, changed } of results) {
    if (state === 'broken') warnLine(`user ${harness}: ${detail ?? 'could not register'}`);
    else if (changed) say(`mcp user ${harness}: ${state === 'registered' ? 'registered' : 'removed'}`);
    else if (!quiet) say(`mcp user ${harness}: ${state === 'absent' ? 'not on this machine' : state}`);
  }
}

function installMachine(home, quiet) {
  const server = installServer(SCRIPTS_DIR, { home, kitVersion: values['--kit-version'] ?? null });
  if (server.action !== 'kept' || !quiet) say(`mcp machine: server ${server.action} (v${server.version}, ${machinePaths(home).server})`);
  reportUser(registerUser(makeContext()), quiet);
  if (isInstalledKit()) recordProject(ROOT, { home });
}

function runInstall(quiet) {
  const home = machineHome();
  withMachineLock(home, () => {
    setDecision(home, 'accepted');
    installMachine(home, quiet);
  });
}

function uninstallMachine(home, quiet) {
  const results = unregisterUser(makeContext());
  reportUser(results, quiet);
  setDecision(home, 'declined');
  if (results.some((item) => item.keepsServer)) {
    warnLine(`server kept at ${machinePaths(home).server}: the Claude Code user entry could not be removed; decision declined — run pnpm sdd:mcp --uninstall again`);
    return;
  }
  const removed = removeServer(home);
  if (removed || !quiet) say(`mcp machine: server ${removed ? 'removed' : 'was not installed'}; decision declined`);
}

function runUninstall(quiet) {
  const home = machineHome();
  withMachineLock(home, () => uninstallMachine(home, quiet));
}

function repairAccepted(home, quiet) {
  if (readMachineConfig(home).decision === 'accepted') installMachine(home, quiet);
}

function runRepair(quiet) {
  const home = machineHome();
  const { decision } = readMachineConfig(home);
  if (decision === 'accepted') withMachineLock(home, () => repairAccepted(home, quiet));
  else if (!quiet) say(`mcp machine: decision ${decision ?? 'not taken yet'} - nothing to repair${decision === null ? ' (pnpm sdd:mcp --install)' : ''}`);
}

function runDecision() {
  const decision = values['--decision'];
  setDecision(machineHome(), decision);
  say(`mcp machine: decision ${decision}`);
}

async function machineStatus() {
  const home = machineHome();
  const config = readMachineConfig(home);
  const server = installedServer(home);
  const probe = server.installed ? await probeServer(server.entry, home) : null;
  return {
    decision: config.decision,
    server_version: server.version,
    installed: server.installed,
    responds: probe === null ? null : probe.ok,
    ...(probe && !probe.ok ? { error: probe.error } : {}),
  };
}

async function runStatus(asJson) {
  const machineOnly = has('--machine');
  const { doc } = readToolsDocument(ROOT);
  const enabled = machineOnly ? null : sddMcpEnabled(doc);
  const server = machineOnly ? null : existsSync(SERVER) ? await probeServer(SERVER, ROOT) : { ok: false, error: 'sdd/scripts/sdd-mcp.mjs is missing' };
  const machine = await machineStatus();
  const user = userStates(makeContext());
  const projects = knownProjects(machineHome()).length;
  const status = { ...(machineOnly ? {} : { enabled, registered: registrationStates(ROOT), server }), machine, user, projects };
  if (asJson) say(JSON.stringify(status, null, 2));
  else {
    if (!machineOnly) {
      say(`sdd_mcp: ${enabled ? 'on' : 'off'}`);
      for (const [file, state] of Object.entries(status.registered)) say(`  ${file}: ${state}`);
      say(server.ok ? `server: ${server.name} ${server.version} · protocol ${server.protocolVersion} · ${server.tools} tools` : `server: ${server.error}`);
    }
    const answers = machine.responds === null ? 'not installed' : machine.responds ? 'answers initialize' : `does not answer (${machine.error})`;
    say(`machine: decision ${machine.decision ?? 'not taken yet'} · server ${machine.installed ? `v${machine.server_version ?? '?'}` : 'not installed'} · ${answers}`);
    for (const { harness, state, detail } of user) say(`  user ${harness}: ${state}${detail ? ` (${detail})` : ''}`);
    say(`projects known to the machine: ${projects}`);
  }
  if (machineOnly) return machine.installed && !machine.responds ? 1 : 0;
  return enabled && !server.ok ? 1 : 0;
}

async function main() {
  if (has('--help')) return say(USAGE);
  const badDecision = values['--decision'] !== undefined && !DECISIONS.includes(values['--decision']);
  if (unknown || badDecision || (has('--install') && has('--uninstall'))) {
    process.stderr.write(`${unknown ? `unknown option ${unknown}` : 'invalid options'}\n${USAGE}\n`);
    process.exitCode = 2;
    return;
  }
  if (has('--status')) {
    process.exitCode = await runStatus(has('--json'));
    return;
  }
  if (has('--uninstall')) return runUninstall(has('--quiet'));
  if (has('--install')) return runInstall(has('--quiet'));
  if (values['--decision'] !== undefined && !has('--repair') && !has('--project')) return runDecision();
  if (values['--decision'] !== undefined) runDecision();
  if (has('--enable') || has('--disable')) {
    writeSwitch(has('--enable'));
    say(`tools.json: sdd_mcp.enabled = ${has('--enable')}`);
  }
  runProject(has('--quiet'));
  if (has('--repair')) runRepair(has('--quiet'));
}

try {
  await main();
} catch (error) {
  if (has('--project') || has('--repair') || args.length === 0 || has('--quiet')) warnLine(`skipped: ${error.message}`);
  else {
    process.stderr.write(`✗ ${error.message}\n`);
    process.exitCode = 1;
  }
}
