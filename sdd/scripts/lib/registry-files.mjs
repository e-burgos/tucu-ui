import { existsSync, readdirSync } from 'fs';
import { join } from 'path';

const ROOT_REGISTRIES = [
  'global.json',
  'api.json',
  'components.json',
  'schema.json',
  'fixes.json',
  'tasks.json',
  'catalog.json',
  'reservations.json',
  'specs/index.json',
];
const CYCLE_DIR_RE = /^cycle-\d{2}$/;
const CYCLE_REGISTRIES = ['cycle.json', 'tasks.json'];

function cycleRegistries(sddDir, spec) {
  const cyclesDir = join(sddDir, 'specs', spec, 'cycles');
  if (!existsSync(cyclesDir)) return [];
  return readdirSync(cyclesDir)
    .filter((cycle) => CYCLE_DIR_RE.test(cycle))
    .flatMap((cycle) => CYCLE_REGISTRIES.map((file) => `specs/${spec}/cycles/${cycle}/${file}`));
}

export function listRegistryFiles(sddDir) {
  const specsDir = join(sddDir, 'specs');
  const specs = existsSync(specsDir)
    ? readdirSync(specsDir, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith('spec-'))
    : [];
  return [...ROOT_REGISTRIES, ...specs.flatMap((spec) => cycleRegistries(sddDir, spec.name))].filter((rel) =>
    existsSync(join(sddDir, rel)),
  );
}
