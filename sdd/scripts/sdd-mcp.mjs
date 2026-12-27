#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProjectResolver, isProjectRoot } from './lib/mcp-projects.mjs';
import { createMcpServer, serveStdio } from './lib/mcp-server.mjs';

const USAGE = `Usage: node sdd/scripts/sdd-mcp.mjs

  MCP server of the SDD kit over stdio (JSON-RPC 2.0, one message per line). It exposes the commands of
  sdd/commands.json as typed tools (sdd_<name>), plus sdd_projects, sdd_status and sdd_context, and the
  sdd:// resources of the project. It runs the kit scripts of the project; it implements nothing itself.
  stdout carries only the protocol; logs go to stderr.
  Register it with: node sdd/scripts/sdd-mcp-setup.mjs --project

  --help      print this text
  --version   print the kit version of this server

Exits 0 when the client closes stdin or on SIGTERM/SIGINT (running commands are stopped first),
2 on a usage error.`;

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = resolve(SCRIPT_DIR, '..', '..');
const OWN_KIT = isProjectRoot(SERVER_ROOT) ? SERVER_ROOT : null;

function readVersion(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).kit_version ?? null;
  } catch {
    return null;
  }
}

const kitVersion = () =>
  (OWN_KIT ? readVersion(join(OWN_KIT, 'sdd', 'kit.json')) : null) ?? readVersion(join(SCRIPT_DIR, 'server.json')) ?? '0.0.0';

const logError = (message) => process.stderr.write(`[sdd-mcp] ${message}\n`);
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(`${USAGE}\n`);
} else if (args.includes('--version')) {
  process.stdout.write(`${kitVersion()}\n`);
} else if (args.length > 0) {
  logError(`unknown argument ${args[0]}\n${USAGE}`);
  process.exitCode = 2;
} else {
  const projects = createProjectResolver({ serverRoot: OWN_KIT });
  const server = createMcpServer({ projects, serverRoot: OWN_KIT, version: kitVersion(), log: logError });
  const serving = serveStdio({ server, input: process.stdin, output: process.stdout });
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, serving.shutdown);
  await serving;
}
