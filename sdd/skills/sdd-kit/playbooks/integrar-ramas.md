# Integrar ramas y registros

Cuándo: merge o rebase entre ramas con specs distintas; conflictos en `sdd/**/*.json`.
Los drivers unen por identidad (id, módulo, spec, nombre, ruta) en vez de por línea.

1. `sdd_merge_drivers_status {}` · `pnpm sdd:merge-drivers status` → si cada driver está en `.git/config` y `sdd/.gitattributes` tiene sus líneas.
2. Faltan: `sdd_merge_drivers_install {}` · `pnpm sdd:merge-drivers` → los registra en el `.git/config`
   local (idempotente; fuera de git no hace nada). Sin drivers, git une como texto.
3. Hacer el merge. Los registros con el mismo campo cambiado distinto en cada lado quedan con
   marcas de conflicto: resolverlos a mano conservando ambos ids.
4. `tasks.json` de índice y `catalog.json` son generados (se queda el nuestro): regenerar con
   `sdd_rebuild_tasks_index {}` · `pnpm sdd:rebuild-tasks-index` y
   `sdd_rebuild_catalog {}` · `pnpm sdd:rebuild-catalog`.
5. Formato canónico: `sdd_format_check {}` · `pnpm sdd:format --check` → lista lo que está fuera de
   formato (exit 1); `sdd_format {}` · `pnpm sdd:format` reescribe solo el layout, nunca el contenido.
6. `sdd_validate {}` · `pnpm sdd:validate` en verde antes de commitear la integración.
7. Ids duplicados tras el merge: no renumerar a ciegas; ver `specs-en-paralelo.md` (reservas) y avisar al dev.
