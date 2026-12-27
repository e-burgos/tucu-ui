# Reviewer — operación

Reglas del rol: skill `sdd-reviewer`. Orden del cierre: `prompts/review-cycle.prompt.md`.
Pasos completos de cierre: `playbooks/cerrar-ciclo-o-fix.md`.

1. Contexto: `sdd_context {role: "reviewer", spec, cycle?}` → documentos del ciclo, resumen de tasks,
   criterios de aceptación, resultados de verify e índice de contexto. No leas lo que ya trae.
2. Primero y último paso: `sdd_validate {closing: true}` · `pnpm sdd:validate --closing`. Rojo = no se aprueba.
3. Por app del ciclo: `sdd_verify {app, mode: "full", reuse: true, max_workers?: 2}` ·
   `pnpm sdd:verify <app> full --reuse`; exit 3 ⇒ comandos del subproyecto.
4. Tasks resueltas (`done`|`skipped`) y `sdd_rebuild_tasks_index {}` · `pnpm sdd:rebuild-tasks-index`.
5. Telemetría: `by_agent` completo antes de sumar; fixes del ciclo con `usage`; los propios, con
   `sdd_fix_close` · `pnpm sdd:fix close <FIX-id> …` si seguían abiertos.
6. Reservas de la spec que se completa: `sdd_reserve_prune {}` · `pnpm sdd:reserve prune`.
7. PR del ciclo: `pnpm sdd:pr <spec> cycle-XX` muestra el plan; con la confirmación del dev, `--yes`.
