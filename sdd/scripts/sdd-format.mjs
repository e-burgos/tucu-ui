#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { canonicalJson, isCanonicalJson } from './lib/registry-format.mjs';
import { listRegistryFiles } from './lib/registry-files.mjs';

const SDD = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');

const USAGE = `Usage: pnpm sdd:format [--check] [--json]

  Rewrites the SDD registries in the canonical format: JSON.stringify(doc, null, 2) plus a final
  newline, LF line endings. Content never changes, only layout: a file whose rewrite would alter
  data (duplicate keys, integers beyond the safe range, numbers out of range) is skipped and
  reported so you can fix it by hand.
  Covered: sdd/{global,api,components,schema,fixes,tasks,catalog,reservations}.json,
  sdd/specs/index.json and every cycle.json / tasks.json under sdd/specs/*/cycles/.
  Not covered (kit or dev configuration): packs, pricing, tools, verify and kit.json.
  --check     only reports the files out of format and exits 1 if there are any (writes nothing)
  --json      structured output for agents

Exits 0 when every registry is canonical (or was rewritten), 1 when --check finds files out of
format, a registry does not parse or a file was skipped to avoid changing its data.`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}
const check = args.includes('--check');
const json = args.includes('--json');

function readText(rel) {
  return readFileSync(join(SDD, rel), 'utf8');
}

function parses(text) {
  try {
    JSON.parse(text.replace(/^﻿/, ''));
    return true;
  } catch {
    return false;
  }
}

const JSON_TOKEN_RE = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\]:,]/g;

function numberLoss(literal) {
  const value = Number(literal);
  if (!Number.isFinite(value)) return `number ${literal} is out of range`;
  if (Number.isInteger(value) && !Number.isSafeInteger(value)) return `integer ${literal} is beyond the safe range`;
  return null;
}

function keyLoss(token, keys) {
  const key = JSON.parse(token);
  if (keys.has(key)) return `duplicate key "${key}"`;
  keys.add(key);
  return null;
}

function tokenLoss(token, scopes, expectingKey) {
  if (token === '{') scopes.push(new Set());
  else if (token === '[') scopes.push(null);
  else if (token === '}' || token === ']') scopes.pop();
  else if (token.startsWith('"')) return expectingKey ? keyLoss(token, scopes.at(-1)) : null;
  else if (/^-?\d/.test(token)) return numberLoss(token);
  return null;
}

const opensKey = (token, scopes) => token === '{' || (token === ',' && scopes.at(-1) instanceof Set);

function dataLosses(text) {
  const scopes = [];
  const losses = [];
  let expectingKey = false;
  for (const [token] of text.replace(/^\uFEFF/, '').matchAll(JSON_TOKEN_RE)) {
    const loss = tokenLoss(token, scopes, expectingKey);
    if (loss) losses.push(loss);
    expectingKey = opensKey(token, scopes);
  }
  return [...new Set(losses)];
}

function rewrite(rel, text) {
  writeFileSync(join(SDD, rel), canonicalJson(JSON.parse(text.replace(/^﻿/, ''))));
}

const unparseable = [];
const outOfFormat = [];
const lossy = [];
for (const rel of listRegistryFiles(SDD)) {
  const text = readText(rel);
  if (!parses(text)) unparseable.push(rel);
  else if (!isCanonicalJson(text)) {
    outOfFormat.push(rel);
    const losses = dataLosses(text);
    if (losses.length) lossy.push({ file: rel, losses });
  }
}

const lossyFiles = new Set(lossy.map((entry) => entry.file));
if (!check) for (const rel of outOfFormat.filter((file) => !lossyFiles.has(file))) rewrite(rel, readText(rel));

const result = { mode: check ? 'check' : 'write', out_of_format: outOfFormat, unparseable, lossy };
const failed = unparseable.length > 0 || lossy.length > 0 || (check && outOfFormat.length > 0);

if (json) console.log(JSON.stringify(result, null, 2));
else {
  const verb = check ? 'out of format' : 'rewritten';
  const rewritten = outOfFormat.filter((rel) => check || !lossyFiles.has(rel));
  for (const rel of rewritten) console.log(`  ${verb}: sdd/${rel}`);
  for (const rel of unparseable) console.error(`  invalid JSON: sdd/${rel}`);
  for (const entry of lossy) console.error(`  ${check ? 'would skip' : 'skipped'} sdd/${entry.file}: rewriting it would change data (${entry.losses.join('; ')}) — fix it by hand`);
  if (!outOfFormat.length && !unparseable.length) console.log('[sdd-format] every registry is already canonical');
  else if (check && outOfFormat.length) console.log(`[sdd-format] ${outOfFormat.length} file(s) out of format — run pnpm sdd:format`);
  else if (rewritten.length) console.log(`[sdd-format] ${rewritten.length} file(s) rewritten`);
}
process.exit(failed ? 1 : 0);
