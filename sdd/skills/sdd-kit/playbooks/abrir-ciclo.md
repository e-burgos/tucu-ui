# Abrir un ciclo

Cuándo: funcionalidad nueva sobre una spec registrada. Lo hace el orquestador (flow `lite`: el único actor).
Reglas: `rules/sdd-gates.md` (GATE A, flow). Formatos de `cycle.json` y `brief.yaml`: skill `sdd-file-structure`.

1. `sdd_gate {spec}` · `pnpm sdd:gate <spec>` → GATE A, una línea por condición A1–A5 y
   `APPROVED`|`BLOCKED` (bloqueado: parar y completar lo que dice). `APPROVED` ata la sesión a la spec.
2. Decidir el `flow` una sola vez (`full`|`reduced`|`lite`, tabla en `sdd-gates.md`).
3. Con otras specs en vuelo: reservar ids antes de diseñar (`specs-en-paralelo.md`).
4. Escribir `brief.yaml` (o `plan.md` en `lite`), `cycle.json` con `status: "in-progress"` y `flow`,
   y mover el módulo a `in_progress_modules` de `global.json` (a mano, contra su schema).
5. Rama del ciclo (perfil `team`, o `github.branch_per_cycle: "on"`): `pnpm sdd:branch <spec> cycle-XX`
   (solo `pnpm`; `--force` si la política está apagada) → crea o cambia a `feat/<slug>-cycle-XX`.
6. `sdd_validate {}` · `pnpm sdd:validate` → el ciclo no queda registrado hasta que esté en verde.
7. Planner y arquitecto escriben sus documentos (`roles/*.md`); luego `sdd_rebuild_tasks_index {}` ·
   `pnpm sdd:rebuild-tasks-index` regenera el índice `sdd/tasks.json`.
8. Quien va a implementar: `sdd_gate {spec, cycle: "cycle-XX"}` · `pnpm sdd:gate <spec> cycle-XX` →
   GATE B `APPROVED` ata **esa** sesión al ciclo. Sin `APPROVED` no hay código.
9. Despachar bloques con el paquete de cada rol: `roles/orchestrator.md`.
