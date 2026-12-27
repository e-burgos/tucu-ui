# Planner — operación

Reglas del rol: skill `sdd-planner`. Schema de `tasks.json`: skill `sdd-data-schemas`.

1. Contexto: `sdd_context {role: "planner", spec, cycle?}` → `functional.md`, índice del architect,
   índice de contexto y las plantillas de `planner.md` y `tasks.json`.
2. Escribí `planner.md` y `tasks.json` (`prerequisites.tasks_generated: true`, `batches` si corresponde).
3. `sdd_rebuild_tasks_index {}` · `pnpm sdd:rebuild-tasks-index` → índice `sdd/tasks.json`.
4. `sdd_validate {}` · `pnpm sdd:validate` en verde.
5. Registrá tu `usage` en `cycle.json → metrics.usage.by_agent[]`.
