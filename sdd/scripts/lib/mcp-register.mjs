import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MCP_TARGETS, containerState, planRemove, planUpsert, readMcpConfig, writeMcpConfig } from '../mcp-config.mjs';

export const SDD_MCP_SERVER_NAME = 'sdd';
export const SDD_MCP_SCRIPT = 'sdd/scripts/sdd-mcp.mjs';

const SDD_MCP_LABELS = {
  '.mcp.json': { label: 'Claude Code' },
  '.vscode/mcp.json': { label: 'Copilot' },
  '.gemini/settings.json': { label: 'Gemini CLI', harnesses: ['gemini'] },
};

export const SDD_MCP_TARGETS = [
  ...MCP_TARGETS.map((target) => ({ ...target, ...SDD_MCP_LABELS[target.file] })),
  { file: '.agents/mcp_config.json', container: 'mcpServers', harnesses: ['antigravity'], label: 'Antigravity' },
];

export function kitSddEntry(target) {
  const entry = { command: 'node', args: [SDD_MCP_SCRIPT] };
  const wantsType = SDD_MCP_TARGETS.find((item) => item.file === target)?.stdioType === true;
  return wantsType ? { type: 'stdio', ...entry } : entry;
}

export function isKitSddEntry(entry) {
  if (entry === null || typeof entry !== 'object' || !Array.isArray(entry.args)) return false;
  return entry.command === 'node' && entry.args.some((arg) => arg === SDD_MCP_SCRIPT);
}

export function readToolsDocument(root) {
  const path = join(root, 'sdd', 'tools.json');
  if (!existsSync(path)) return { state: 'missing', doc: null };
  try {
    return { state: 'ok', doc: JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, '')) };
  } catch {
    return { state: 'broken', doc: null };
  }
}

export function sddMcpEnabled(tools) {
  return tools?.sdd_mcp?.enabled !== false;
}

const pathOf = (root, target) => join(root, ...target.file.split('/'));

function stateOf(root, target) {
  const config = readMcpConfig(pathOf(root, target), SDD_MCP_SERVER_NAME);
  if (config.state === 'missing') return 'no-file';
  if (config.state === 'broken') return 'broken';
  const container = containerState(config.doc, target.container);
  if (container === 'invalid') return 'invalid-container';
  if (container === 'absent' || !Object.hasOwn(config.doc[target.container], SDD_MCP_SERVER_NAME)) return 'missing';
  return isKitSddEntry(config.doc[target.container][SDD_MCP_SERVER_NAME]) ? 'registered' : 'custom';
}

export function registrationStates(root) {
  return Object.fromEntries(SDD_MCP_TARGETS.map((target) => [target.file, stateOf(root, target)]));
}

function applyToTarget(root, target, enabled) {
  const file = pathOf(root, target);
  const config = readMcpConfig(file, SDD_MCP_SERVER_NAME);
  if (config.state === 'broken') return { outcome: 'broken', reason: config.reason };
  const doc = config.state === 'ok' ? config.doc : {};
  if (!enabled && config.state === 'missing') return { outcome: 'absent' };
  const plan = enabled
    ? planUpsert(doc, target.container, SDD_MCP_SERVER_NAME, kitSddEntry(target.file), isKitSddEntry)
    : planRemove(doc, target.container, SDD_MCP_SERVER_NAME, isKitSddEntry);
  if (['created', 'updated', 'removed'].includes(plan.outcome)) writeMcpConfig(file, plan.doc);
  return { outcome: plan.outcome };
}

export function applyRegistration(root, enabled) {
  return Object.fromEntries(SDD_MCP_TARGETS.map((target) => [target.file, applyToTarget(root, target, enabled)]));
}
