import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { INVALID_PARAMS, McpError, projectInfo } from './mcp-projects.mjs';

export const RESOURCE_NOT_FOUND = -32002;
const URI_RE = /^sdd:\/\/([^/]+)\/(.+)$/;
const SPEC_RE = /^[a-z0-9][a-z0-9-]*$/;
const CYCLE_RE = /^cycle-\d{2}$/;
const CYCLE_FILES = ['cycle.json', 'tasks.json', 'brief.yaml', 'functional.md', 'planner.md', 'architect.md', 'plan.md'];
const MIME_BY_EXTENSION = { '.json': 'application/json', '.md': 'text/markdown', '.yaml': 'application/yaml' };

const FIXED = [
  { key: 'global', file: 'sdd/global.json', description: 'Project, modules and profile (sdd/global.json)' },
  { key: 'specs', file: 'sdd/specs/index.json', description: 'Spec registry (sdd/specs/index.json)' },
  { key: 'fixes', file: 'sdd/fixes.json', description: 'Fix registry (sdd/fixes.json)' },
  { key: 'reservations', file: 'sdd/reservations.json', description: 'Id reservations (sdd/reservations.json)' },
];

const mimeOf = (file) => MIME_BY_EXTENSION[file.slice(file.lastIndexOf('.'))] ?? 'text/plain';
const uriOf = (name, path) => `sdd://${encodeURIComponent(name)}/${path}`;

const insideRoot = (root, target) => {
  const path = relative(root, target);
  return path !== '' && !path.startsWith('..') && !path.split(sep).includes('..');
};

function safeRead(root, absolute) {
  if (!existsSync(absolute)) return null;
  const real = realpathSync(absolute);
  if (!insideRoot(realpathSync(root), real)) throw new McpError(INVALID_PARAMS, 'resource outside the project');
  return readFileSync(real, 'utf8');
}

export function listResources(roots) {
  return roots.flatMap((root) => {
    const { name } = projectInfo(root);
    return FIXED.map((item) => ({
      uri: uriOf(name, item.key),
      name: `${name}/${item.key}`,
      description: item.description,
      mimeType: 'application/json',
    }));
  });
}

export function listTemplates(roots) {
  return roots.map((root) => {
    const { name } = projectInfo(root);
    return {
      uriTemplate: `${uriOf(name, 'specs')}/{spec}/cycles/{cycle}`,
      name: `${name}/cycle`,
      description: 'A cycle of a spec: cycle.json, tasks.json and the documents of its flow',
      mimeType: 'application/json',
    };
  });
}

function specFolderOf(root, spec) {
  const index = JSON.parse(readFileSync(join(root, 'sdd', 'specs', 'index.json'), 'utf8')).specs ?? [];
  const entry = index.find((item) => item.id === spec) ?? index.find((item) => item.slug === spec);
  return entry?.folder ?? null;
}

function readCycle(root, uriBase, spec, cycle) {
  if (!SPEC_RE.test(spec) || !CYCLE_RE.test(cycle)) throw new McpError(INVALID_PARAMS, 'invalid spec or cycle in the resource uri');
  const folder = specFolderOf(root, spec);
  if (folder === null) throw new McpError(RESOURCE_NOT_FOUND, `spec "${spec}" is not in sdd/specs/index.json`);
  const dir = join(root, folder, 'cycles', cycle);
  const contents = CYCLE_FILES.flatMap((file) => {
    const text = safeRead(root, join(dir, file));
    return text === null ? [] : [{ uri: `${uriBase}/${file}`, mimeType: mimeOf(file), text }];
  });
  if (contents.length === 0) throw new McpError(RESOURCE_NOT_FOUND, `${spec}/${cycle} has no documents`);
  return contents;
}

export function parseResourceUri(uri) {
  const match = URI_RE.exec(String(uri ?? ''));
  if (!match) throw new McpError(INVALID_PARAMS, `unsupported resource uri "${uri}" (expected sdd://<project>/<resource>)`);
  return { name: decodeURIComponent(match[1]), path: match[2] };
}

export function readResource(resolveProject, uri) {
  const { name, path } = parseResourceUri(uri);
  const project = resolveProject(name);
  const fixed = FIXED.find((item) => item.key === path);
  if (fixed) {
    const text = safeRead(project.path, join(project.path, ...fixed.file.split('/')));
    if (text === null) throw new McpError(RESOURCE_NOT_FOUND, `${fixed.file} does not exist in ${project.name}`);
    return [{ uri, mimeType: 'application/json', text }];
  }
  const cycle = /^specs\/([^/]+)\/cycles\/([^/]+)$/.exec(path);
  if (cycle) return readCycle(project.path, uri, cycle[1], cycle[2]);
  throw new McpError(RESOURCE_NOT_FOUND, `unknown resource "${path}"`);
}
