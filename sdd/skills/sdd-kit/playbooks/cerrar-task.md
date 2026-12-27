# Implementar y cerrar una task

Cuándo: hay `cycle.json` `in-progress` y GATE B `APPROVED` en esta sesión. Reglas: `rules/sdd-execution.md`.

1. Contexto: el paquete que te dio el orquestador; sin paquete, `sdd_context {role, spec, unit}`.
2. Implementar solo la task en curso (código + tests, sin comentarios: `rules/sdd-code-style.md`).
3. `sdd_verify {app, mode: "quick", files: [...], unit: "TASK-NNN", max_workers?: 2}` ·
   `pnpm sdd:verify <app> quick --files a,b --unit TASK-NNN [--maxWorkers 2]` → una línea por
   comando; si falla, las últimas 40 líneas y la ruta del log. Exit 3 = el subproyecto no tiene
   entrada en `sdd/verify.json`: verificá con sus comandos y decilo. `--maxWorkers` acota los
   workers (máquinas chicas).
4. Commit (uno por task) y responder **una línea**: task, sha, resultado del verify.
5. Última task del bloque: `sdd_verify {app, mode: "full", unit: "B-NN", reuse?: true, wait?: N}` ·
   `pnpm sdd:verify <app> full --unit B-NN [--reuse] [--wait N]` → persiste el resultado en
   `artifacts/verify/`; exit 75 = el lease de la máquina está ocupado, esperá.
6. Cerrar la task (la hace el orquestador; sin él, la sesión que implementó):
   `sdd_task_start {spec, cycle, task}` · `pnpm sdd:task <spec> cycle-XX TASK-NNN start` → `in-progress`.
   `sdd_task_done {spec, cycle, task, commit, tokens, model, effort, agent, approx?, source?, batch?, pack_miss?}` ·
   `pnpm sdd:task <spec> cycle-XX TASK-NNN done --commit <sha> --tokens N --model … --effort … --agent … [--approx]`
   → `status: done`, `files`, `usage`; regenera el índice y valida (exit 1 si queda en rojo).
7. Nunca editar `tasks.json` a mano. Una ruta leída fuera del paquete va en `pack_miss`.
8. Falla dos veces: avisar con el detalle; no improvisar fuera del contrato.
