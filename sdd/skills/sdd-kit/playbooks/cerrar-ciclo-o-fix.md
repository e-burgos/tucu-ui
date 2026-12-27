# Cerrar un ciclo o un fix

Cuándo: todas las tasks resueltas (ciclo) o el fix implementado. Lo hace el reviewer (en `lite`, el único actor).
Reglas: `rules/sdd-context.md` (CONTEXTO y MEMORIA GATE), `rules/sdd-model-budget.md` (TELEMETRÍA GATE),
`prompts/review-cycle.prompt.md` (orden del cierre). Formato de `cycle.json`: `sdd-file-structure` §3.3.

1. `sdd_validate {closing: true}` · `pnpm sdd:validate --closing` → valida todos los registros y, en el cierre,
   avisa si el journal pide destilación; rojo = devolver al implementador. Correrlo primero y de nuevo al final.
2. Código verificado por app: `sdd_verify {app, mode: "full", reuse: true, max_workers?: 2}` ·
   `pnpm sdd:verify <app> full --reuse [--maxWorkers 2]` → resultados en `artifacts/verify/*.json`.
3. Tasks: cada una `done` o `skipped` (motivo en `reviewer_report.notes`), nunca `done` sin hacerse.
   `sdd_rebuild_tasks_index {}` · `pnpm sdd:rebuild-tasks-index`.
4. Fixes del ciclo: los `implemented` pasan a `validated` o `absorbed` en `sdd/fixes.json`.
   Un fix propio se cierra con `sdd_fix_close` (ver `fix-sobre-spec-cerrada.md`).
5. Fragmento aditivo de contexto del subproyecto en `updates/` y, si hubo lección, entrada de journal.
6. `cycle.json`: `completed_at`, `reviewer_report`, `metrics.usage.by_agent` completo; `global.json` y
   `specs/index.json` según corresponda.
7. Reservas de la spec completada: `sdd_reserve_prune {}` · `pnpm sdd:reserve prune`.
8. `sdd_validate {closing: true}` en verde → `reviewer_report.tests["sdd:validate"]` y recién ahí `status: "completed"`.
9. PR del ciclo (rama por ciclo): `pnpm sdd:pr <spec> cycle-XX` imprime el plan y no cambia nada;
   mostralo al dev y solo con su confirmación `pnpm sdd:pr <spec> cycle-XX --yes` (push + PR).
